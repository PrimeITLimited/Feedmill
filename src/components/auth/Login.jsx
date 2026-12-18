'use client';
import { actionFeedback } from '../ui/action-feedback';

import { ArrowLeft, ArrowRight, LogIn, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import Image from 'next/image';
import { forgotPassword, login } from '../../app/actions';
import logo from '../assets/logoT.png';
import artwork from '../assets/login-artwork.jpg';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState(1);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    setMessage('');
    if (step === 1) {
      if (!identifier.trim()) return;
      setStep(2);
      return;
    }
    if(busy)return;
    setBusy(true);
    try {
      const result = await actionFeedback(()=>login({ identifier, password }),{loading:'Signing in…',success:'Signed in successfully',failure:'Unable to sign in. Please try again.',reload:true});
      if (result.error) setMessage(result.error);
      else window.location.reload();
    } catch {
      setMessage('Unable to sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const field = 'h-11 w-full rounded-lg border border-border bg-transparent px-4 text-sm outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/30 dark:border-border';

  return (
    <main className="flex min-h-[100dvh] w-full bg-canvas text-foreground dark:bg-canvas dark:text-foreground">
      <section className="relative flex min-h-[100dvh] min-w-0 flex-1 flex-col items-center justify-center px-6 pb-16 pt-24">
        <div className="absolute left-6 top-6 text-xl font-semibold tracking-tight sm:left-12 sm:top-12">
          Khulna Feed Mills Limited.
        </div>
        <div className="w-full max-w-[290px]">
          <div className="mb-6 flex justify-center">
            <Image src={logo} alt="Rupsha Khulna Feed Mills Limited" className="h-28 w-auto object-contain" priority />
          </div>
          <h1 className="mb-7 text-center text-2xl font-bold tracking-tight">Welcome back</h1>
          <form onSubmit={submit} className="space-y-5">
            {step === 1 ? (
              <input key="identifier" aria-label="Email or username" autoComplete="username" required value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Enter email or username" className={field} />
            ) : (
              <>
                <div className="flex items-center gap-2 text-sm text-secondary dark:text-secondary">
                  <button type="button" disabled={busy} aria-label="Change email or username" onClick={() => { setStep(1); setPassword(''); setMessage(''); setShow(false); }} className="shrink-0 rounded-full p-1 hover:bg-black/5 dark:hover:bg-white/10"><ArrowLeft size={16} /></button>
                  <span className="min-w-0 truncate">{identifier}</span>
                </div>
                <input type="hidden" name="username" autoComplete="username" value={identifier} />
                <div className="relative">
                  <input key="password" aria-label="Password" autoFocus required minLength={8} type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" className={`${field} pr-11`} />
                  <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary dark:text-secondary">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
                </div>
                <div className="text-right">
                  <button type="button" onClick={async () => { try { setMessage((await actionFeedback(forgotPassword,{loading:'Checking account recovery…'})).error); } catch { setMessage('Please contact your administrator.'); } }} className="text-xs underline underline-offset-2">Forgot password?</button>
                </div>
              </>
            )}
            {message && <p role="alert" className="text-xs text-danger">{message}</p>}
            <button type="submit" disabled={busy} className="btn-primary w-full h-12">
              {step === 1 ? <ArrowRight size={16}/> : <LogIn size={16}/>} {busy ? 'Signing in...' : step === 1 ? 'Continue' : 'Log in'}
            </button>
          </form>
          <p className="mt-6 text-center text-xs leading-relaxed text-secondary dark:text-secondary">Accounts are created by your administrator.</p>
        </div>
      </section>
      <aside className="relative hidden w-[21%] shrink-0 overflow-hidden bg-button-dark lg:block" aria-hidden="true">
        <Image src={artwork} alt="" fill sizes="21vw" className="object-cover" priority />
      </aside>
    </main>
  );
}
