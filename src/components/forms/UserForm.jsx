'use client';
import { Save as ActionSave, ArrowLeft, ArrowRight } from 'lucide-react';
import { FormSection, FormActions, modalPrimary, useModalFormId } from '../ui/ModalForm';
import { useState } from 'react';
import ModeratorPhoto from './ModeratorPhoto';
import DealerWizard from './DealerWizard';
import { saveUser } from '../../app/actions';
import { Field, SelectField } from '../ui/UI';
function StaffForm({ item, onDone, selectedRole }) {
  const [form, setForm] = useState({
      photo: item?.photo || '',
      name: item?.name || '',
      email: item?.email || '',
      phone: item?.phone || '',
      address: item?.address || '',
      status: item?.status || 'active',
      role: 'moderator',
      employee_id: item?.employee_id || '',
      designation: item?.designation || '',
      username: item?.username || '',
      password: '',
      confirmPassword: '',
    }),
    [step, setStep] = useState(0),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false), [reading,setReading]=useState(false);
  const change = (k, v) => setForm(f => ({ ...f, [k]: v }));
  async function submit(e) {
    e.preventDefault();
    setError('');
    if (reading || busy) return;
    if (step < 2 && !item) { setStep(step + 1); return; }
    setBusy(true);
    try {
      const { photo, ...account } = form;
      const r = await saveUser({ ...account, id: item?.id });
      if (r.error) setError(r.error); else onDone();
    } catch (e) { setError(e.message || 'Unable to save user'); }
    finally { setBusy(false); }
  }
  const formId = useModalFormId();
  return (
    <form id={formId} onSubmit={submit} className="space-y-4">
      <div className="flex gap-2 overflow-x-auto">{['Personal Info','Employment Info','Login Credentials'].map((label,i)=><button type="button" disabled={!item||busy||reading} onClick={()=>{setStep(i);setError('')}} key={label} className={`flex-1 min-w-28 border-t-4 pt-3 text-sm ${i<=step?'border-primary':'border-border text-secondary'}`} aria-current={i===step?'step':undefined}>{i+1}. {label}</button>)}</div>
      <FormSection title={['Personal Info','Employment Info','Login Credentials'][step]}>
      {step===0 && <><ModeratorPhoto value={form.photo} onChange={v=>change('photo',v)} onError={setError} onReading={setReading} busy={busy||reading}/><div className="grid sm:grid-cols-2 gap-4">
        { [['name','Full name'],['email','Email address'],['phone','Phone'],['address','Address']].map(([key,label])=><Field key={key} label={label} type={key==='email'?'email':'text'} value={form[key]} onChange={e=>change(key,e.target.value)}/>) }
      </div></>}
      {step===1 && <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Employee ID" maxLength={500} value={form.employee_id} onChange={e=>change('employee_id',e.target.value)}/>
        <Field label="Designation" maxLength={500} value={form.designation} onChange={e=>change('designation',e.target.value)}/>
      </div>}
      {step===2 && <div className="space-y-4">
        <Field label="Username" required value={form.username} onChange={e=>change('username',e.target.value)}/>
        <Field label={item?'New password':'Initial password (8+ characters)'} required={!item||!!form.confirmPassword} minLength={8} type="password" value={form.password} onChange={e=>change('password',e.target.value)}/>
        <Field label="Confirm password" type="password" minLength={8} required={!item||!!form.password} value={form.confirmPassword} onChange={e=>change('confirmPassword',e.target.value)}/>
        {item && <SelectField label="Account status" value={form.status} options={['active','inactive']} onChange={e=>change('status',e.target.value)}/>}
      </div>}
      </FormSection>
      {error && <p className="text-xs text-danger">{error}</p>}
      <FormActions formId={formId}>{step>0&&<button type="button" className="btn-secondary" disabled={busy||reading} onClick={()=>{setStep(step-1);setError('')}}><ArrowLeft size={16}/>Back</button>}<button className={modalPrimary} disabled={busy||reading}>{step<2&&!item?<ArrowRight size={16}/>:<ActionSave size={16}/>} {busy?'Saving...':step<2&&!item?'Continue':'Save user'}</button></FormActions>
    </form>
  );
}

export function UserForm(props) { const [role,setRole]=useState(props.item?.role||''); if(!role)return <div className="grid sm:grid-cols-3 gap-4">{[['dealer','Dealer'],['mill','Miller'],['moderator','Moderator']].map(([r,label])=><button key={r} type="button" className="rounded-card border border-border bg-canvas p-8 text-lg font-semibold hover:border-primary" onClick={()=>setRole(r)}>{label}</button>)}</div>; return role==='moderator'?<StaffForm {...props} selectedRole={role}/>:<DealerWizard {...props} role={role}/>; }
