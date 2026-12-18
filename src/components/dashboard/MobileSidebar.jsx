'use client';
import Image from 'next/image';
import logo from '../assets/logoT.png';
import { Spinner } from '../ui/Loading';

export default function MobileSidebar({mobileSidebarOpen,setMobileSidebarOpen,tabs,tab,navigate,notificationCounts,pendingTab=null}) {
  return (
    <div aria-hidden={!mobileSidebarOpen} className={`md:hidden fixed inset-0 z-[60] flex transition-[visibility] duration-[250ms] motion-reduce:transition-none ${mobileSidebarOpen ? 'visible' : 'invisible pointer-events-none'}`} onKeyDown={e => { if (e.key === 'Escape') setMobileSidebarOpen(false); }}>
        <button type="button" aria-label="Close sidebar" className={`absolute inset-0 bg-black/30 transition-opacity duration-[250ms] ease-in-out motion-reduce:transition-none ${mobileSidebarOpen ? 'opacity-100' : 'opacity-0'}`} tabIndex={mobileSidebarOpen ? 0 : -1} onClick={() => setMobileSidebarOpen(false)} />
        <div className={`relative h-full w-[min(280px,85vw)] bg-sidebar border-r border-border shadow-float flex flex-col transition-transform duration-[250ms] ease-in-out motion-reduce:transition-none ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="flex items-center justify-between px-4 py-4"><div className="flex min-w-0 items-center gap-3"><Image src={logo} alt="Khulna Feed Mills Limited logo" className="h-12 w-12 shrink-0 object-contain" /><span className="min-w-0 text-base font-semibold leading-tight text-foreground">Khulna Feed Mills Limited</span></div><button tabIndex={mobileSidebarOpen ? 0 : -1} type="button" aria-label="Close sidebar" className="p-2 rounded-lg hover:bg-neutral/10" onClick={() => setMobileSidebarOpen(false)}>✕</button></div>
          <nav aria-label="Mobile sidebar" className="overflow-y-auto p-3 space-y-1">
            {tabs.map(([id, label, Icon]) => <button key={id} tabIndex={mobileSidebarOpen ? 0 : -1} type="button" aria-current={tab === id ? 'page' : undefined} aria-busy={pendingTab===id} disabled={pendingTab!==null} onClick={() => navigate(id)} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm ${tab === id ? 'bg-neutral/10 font-semibold' : 'hover:bg-neutral/5'}`}>{pendingTab===id?<Spinner size={20}/>:<Icon size={20} />}{label}{!!notificationCounts[id] && <span className="ml-auto text-xs">{notificationCounts[id]}</span>}</button>)}
          </nav>
        </div>
      </div>
  );
}
