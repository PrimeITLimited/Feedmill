'use client';
import { actionFeedback } from '../ui/action-feedback';
import { Save as ActionSave } from 'lucide-react';
import { useState } from 'react';
import { updateProfile } from '../../app/actions';
import ModeratorPhoto from './ModeratorPhoto';
import { Field, Primary } from '../ui/UI';
export function ProfileForm({ user, onDone }) {
  const [form, setForm] = useState({
      ...(user.role==='moderator'?{photo:user.photo||''}:{}),
      name: user.name || '',
      email: user.email || '',
      phone: user.phone || '',
      address: user.address || '',
      username: user.username || '',
      currentPassword: '',
      password: '',
    }),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''), [reading,setReading]=useState(false);
  const change = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  async function submit(e) {
    e.preventDefault();
    if(reading||busy)return;
    setBusy(true);
    setError('');
    const { photo, ...account } = form;
    const r = await actionFeedback(()=>updateProfile(account),{success:'Profile updated'});
    setBusy(false);
    if (r.error) setError(r.error);
    else onDone();
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="rounded-xl bg-neutral/[0.025] dark:bg-white/5 px-4 py-3 text-sm">
        Account ID:
        <strong>
          {user.dealer_code ||
            (user.role === 'moderator' ? 'MODERATOR' : 'ADMIN')}
        </strong>
        <span className="text-muted text-xs">(read only)</span>
      </div>
      {user.role==='moderator'&&<ModeratorPhoto value={form.photo} onChange={v=>change('photo',v)} onError={setError} onReading={setReading} busy={busy||reading}/>}
      <div className="grid sm:grid-cols-2 gap-4">
        <Field
          label="Name"
          value={form.name}
          onChange={(e) => change('name', e.target.value)}
        />
        <Field
          label="Email"
          type="email"
          value={form.email}
          onChange={(e) => change('email', e.target.value)}
        />
        <Field
          label="Username"
          required
          value={form.username}
          onChange={(e) => change('username', e.target.value)}
        />
        <Field
          label="Phone"
          value={form.phone}
          onChange={(e) => change('phone', e.target.value)}
        />
        <Field
          label="Address"
          value={form.address}
          onChange={(e) => change('address', e.target.value)}
        />
      </div>
      <div className="border-t border-border/60 dark:border-white/10 pt-4 space-y-4">
        <p className="text-sm font-bold">Change password</p>
        <Field
          label="Current password"
          type="password"
          value={form.currentPassword}
          onChange={(e) => change('currentPassword', e.target.value)}
        />
        <Field
          label="New password (8+ characters)"
          type="password"
          value={form.password}
          onChange={(e) => change('password', e.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <Primary disabled={busy||reading}><ActionSave size={16}/>{busy ? 'Saving...' : 'Save profile'}</Primary>
    </form>
  );
}
