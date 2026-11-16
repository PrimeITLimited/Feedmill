// 'use client';
// import { useState } from 'react';
// import { Eye, EyeOff, ArrowRight, LockKeyhole } from 'lucide-react';
// import { login, forgotPassword } from '../app/actions';
// import logo from '../assets/logo.png'
// export default function Login() {
//   const [identifier, setIdentifier] = useState(''), [password, setPassword] = useState(''), [show, setShow] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState('');
//   async function submit(e) {
//     e.preventDefault();
//     setBusy(true);
//     setMessage('');
//     const result = await login({ identifier, password });
//     setBusy(false);
//     if (result.error) setMessage(result.error); else window.location.reload()
//   }
//   return <main className="min-h-screen bg-[#f0f0f2] dark:bg-[#15161b] p-3 sm:p-5 flex items-center justify-center">
//     <div className="w-full max-w-[1160px] min-h-[680px] rounded-[25px] bg-white dark:bg-[#202127] shadow-soft grid md:grid-cols-2 overflow-hidden p-2">
//       <section className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#1676d9] via-[#343de3] to-[#3830d2] min-h-[280px] md:min-h-full p-8 sm:p-11 flex flex-col justify-between text-white">
//         <div className="absolute glow-motion h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl left-[-60px] top-[-60px]" />
//         <div className="absolute glow-motion h-72 w-72 rounded-full bg-indigo-200/15 blur-3xl right-[-60px] bottom-[-60px]" />
//         <div className="relative">
//           <p className="text-xs font-semibold text-white/70 mb-4">MILLBOARD / BUSINESS OPERATIONS
//           </p>
//           <h1 className="font-display text-3xl sm:text-4xl tracking-tight leading-tight max-w-sm">Everything your business needs, in one place.
//           </h1>
//           <Image
//             src={logo}
//             alt="Rupsha Khulna Feed Mills Limited"
//             width={180}
//             height={180}
//             className="w-32 sm:w-44 h-auto object-contain mt-6"
//             priority
//           />
//         </div>
//         <div className="relative">
//           <p className="text-sm text-white/70 mb-4">Built for your daily operations
//           </p>
//           <div className="flex flex-wrap gap-3 text-xs font-semibold text-white/80">
//             <span>Dealers
//             </span>
//             <span>•
//             </span>
//             <span>Products
//             </span>
//             <span>•
//             </span>
//             <span>Orders
//             </span>
//             <span>•
//             </span>
//             <span>Payments
//             </span>
//           </div>
//         </div>
//       </section>
//       <section className="flex items-center justify-center px-6 py-12 sm:px-12">
//         <div className="w-full max-w-[350px]">
//           <div className="h-11 w-11 rounded-xl bg-accent-600 text-white flex items-center justify-center mb-9">
//             <LockKeyhole size={22} />
//           </div>
//           <h2 className="font-display text-[30px] tracking-tight font-semibold">Welcome back
//           </h2>
//           <p className="text-sm text-gray-400 mt-2 mb-9">Sign in to your account to continue.
//           </p>
//           <form onSubmit={submit} className="space-y-5">
//             <label className="block text-xs font-bold">Username or email
//               <input autoComplete="username" required value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder="Enter your email or username" className="mt-2 w-full h-11 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-accent-500" />
//             </label>
//             <label className="block text-xs font-bold">Password
//               <div className="relative mt-2">
//                 <input required minLength={8} type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" className="w-full h-11 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent px-3 pr-11 text-sm outline-none focus:ring-2 focus:ring-accent-500" />
//                 <button type="button" aria-label="Toggle password visibility" onClick={() => setShow(!show)} className="absolute right-3 top-3 text-gray-400">
//                   {show ? <EyeOff size={18} /> : <Eye size={18} />}
//                 </button>
//               </div>
//             </label>
//             <div className="flex justify-end">
//               <button type="button" onClick={async () => setMessage((await forgotPassword()).error)} className="text-xs font-bold text-accent-600">Forgot password?
//               </button>
//             </div>
//             {message && <p role="alert" className="text-xs text-red-500">
//               {message}
//             </p>}
//             <button disabled={busy} className="w-full h-11 rounded-lg bg-accent-600 hover:bg-accent-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
//               {busy ? 'Signing in...' : 'Log in'}
//               <ArrowRight size={16} />
//             </button>
//           </form>
//           <p className="text-center text-xs text-gray-400 mt-10">Accounts are created by your administrator.
//           </p>
//         </div>
//       </section>
//     </div>
//   </main>
// }



'use client';

import { useState } from 'react';
import { Eye, EyeOff, ArrowRight, LockKeyhole } from 'lucide-react';
import { login, forgotPassword } from '../app/actions';
import Image from 'next/image';
import logo from '../assets/logoT.png';

export default function Login() {
  const [identifier, setIdentifier] = useState(''),
    [password, setPassword] = useState(''),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');

    const result = await login({ identifier, password });
    setBusy(false);

    if (result.error) setMessage(result.error);
    else window.location.reload();
  }

  return (
    <main className="min-h-screen bg-[#f0f0f2] dark:bg-[#15161b] p-3 sm:p-5 flex items-center justify-center">
      <div className="w-full max-w-[1160px] min-h-[680px] rounded-[25px] bg-white dark:bg-[#202127] shadow-soft grid md:grid-cols-2 overflow-hidden p-2">

        <section className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#1676d9] via-[#343de3] to-[#3830d2] min-h-[280px] md:min-h-full p-8 sm:p-11 flex flex-col justify-between text-white">
          <div className="absolute glow-motion h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl left-[-60px] top-[-60px]" />
          <div className="absolute glow-motion h-72 w-72 rounded-full bg-indigo-200/15 blur-3xl right-[-60px] bottom-[-60px]" />

          <div className="relative">
            <p className="text-xs font-semibold text-white/70 mb-4">
              MILLBOARD / BUSINESS OPERATIONS
            </p>

            <h1 className="font-display text-3xl sm:text-4xl tracking-tight leading-tight max-w-sm">
              Everything your business needs, in one place.
            </h1>

            {/* Corrected Logo */}
            <Image
              src={logo}
              alt="Rupsha Khulna Feed Mills Limited"
              width={180}
              height={180}
              className="w-32 sm:w-80 text-center h-auto object-contain mt-6 pl-45 bg-transparent"
              priority
            />
          </div>

          <div className="relative">
            <p className="text-sm text-white/70 mb-4">
              Built for your daily operations
            </p>

            <div className="flex flex-wrap gap-3 text-xs font-semibold text-white/80">
              <span>Dealers</span>
              <span>•</span>
              <span>Products</span>
              <span>•</span>
              <span>Orders</span>
              <span>•</span>
              <span>Payments</span>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-12 sm:px-12">
          <div className="w-full max-w-[350px]">

            <div className="h-11 w-11 rounded-xl bg-accent-600 text-white flex items-center justify-center mb-9">
              <LockKeyhole size={22} />
            </div>

            <h2 className="font-display text-[30px] tracking-tight font-semibold">
              Welcome back
            </h2>

            <p className="text-sm text-gray-400 mt-2 mb-9">
              Sign in to your account to continue.
            </p>

            <form onSubmit={submit} className="space-y-5">
              <label className="block text-xs font-bold">
                Username or email
                <input
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  placeholder="Enter your email or username"
                  className="mt-2 w-full h-11 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-accent-500"
                />
              </label>

              <label className="block text-xs font-bold">
                Password
                <div className="relative mt-2">
                  <input
                    required
                    minLength={8}
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full h-11 rounded-lg border border-gray-200 dark:border-white/10 bg-transparent px-3 pr-11 text-sm outline-none focus:ring-2 focus:ring-accent-500"
                  />

                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShow(!show)}
                    className="absolute right-3 top-3 text-gray-400"
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={async () =>
                    setMessage((await forgotPassword()).error)
                  }
                  className="text-xs font-bold text-accent-600"
                >
                  Forgot password?
                </button>
              </div>

              {message && (
                <p role="alert" className="text-xs text-red-500">
                  {message}
                </p>
              )}

              <button
                disabled={busy}
                className="w-full h-11 rounded-lg bg-accent-600 hover:bg-accent-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {busy ? 'Signing in...' : 'Log in'}
                <ArrowRight size={16} />
              </button>
            </form>

            <p className="text-center text-xs text-gray-400 mt-10">
              Accounts are created by your administrator.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
