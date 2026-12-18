'use client';
export default function ErrorState({reset}){
 return <main className="min-h-screen bg-canvas flex items-center justify-center p-6"><section className="max-w-md bg-surface rounded-card border border-border p-6 space-y-4"><h1 className="text-xl font-semibold">Could not load this page</h1><p role="alert" className="text-sm text-secondary">Check your connection and try again. If the problem persists, contact your administrator.</p><button type="button" className="btn-primary" onClick={()=>reset()}>Try again</button><a className="block text-sm underline" href="/">Return to sign in or dashboard</a></section></main>;
}
