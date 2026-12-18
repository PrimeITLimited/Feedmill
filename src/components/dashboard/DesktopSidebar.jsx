'use client';
import Image from 'next/image';
import logo from '../assets/logoT.png';
import { Spinner } from '../ui/Loading';
import { useEffect, useState } from 'react';
import { ChevronDown, PanelLeftClose, PanelLeftOpen, Wallet } from 'lucide-react';

const FINANCE = ['deliveries', 'invoices', 'payments', 'ledger'];

export default function DesktopSidebar({ navigate, notificationCounts, tab, tabs, collapsed = false, setCollapsed, pendingTab = null }) {
  const wide = !collapsed;
  const [open, setOpen] = useState(true);
  useEffect(() => { if (FINANCE.includes(tab)) setOpen(true); }, [tab]);
  const main = tabs.filter(([id]) => !FINANCE.includes(id) && id !== 'profile');
  const finance = tabs.filter(([id]) => FINANCE.includes(id));
  const profile = tabs.filter(([id]) => id === 'profile');
  const label = `hidden ${wide ? 'xl:inline' : ''}`;

  const Item = ([id, name, Icon]) => {
    const active = tab === id;
    return (
      <button key={id} title={name} aria-label={name} aria-current={active ? "page" : undefined} aria-busy={pendingTab === id} disabled={pendingTab !== null} onClick={() => navigate(id)}
        className={`relative w-full h-11 rounded-xl px-3 flex items-center justify-center ${wide ? 'xl:justify-start' : ''} gap-3 text-[14px] transition-colors ${active ? 'bg-neutral/[0.05] text-foreground font-medium' : 'text-foreground/70 hover:bg-neutral/[0.04]'}`}>
        {active && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-foreground" />}
        {pendingTab === id ? <Spinner size={20}/> : <Icon size={20} strokeWidth={1.75} className="shrink-0" />}
        <span className={`${label} truncate`}>{name}</span>
        {!!notificationCounts[id] && (
          <span className={`${wide ? 'xl:static xl:ml-auto' : ''} absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1.5 rounded-full bg-button-dark text-white text-[10px] font-semibold flex items-center justify-center`}>
            {notificationCounts[id] > 20 ? '20+' : notificationCounts[id]}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside className={`hidden md:flex h-full min-h-0 shrink-0 flex-col bg-sidebar border-r border-border md:w-[76px] ${wide ? 'xl:w-[248px]' : ''} transition-[width] duration-200`}>
      <div className={`h-20 shrink-0 flex items-center justify-center gap-3 ${wide ? 'xl:justify-start xl:px-4' : ''}`}>
        <Image src={logo} alt="Khulna Feed Mills Limited logo" className="h-12 w-12 shrink-0 object-contain" />
        <span className={`${label} min-w-0 text-base font-semibold leading-tight text-foreground`}>Khulna Feed Mills Limited</span>
      </div>
      <nav className="flex-1 min-h-0 overflow-y-auto px-3 space-y-1">
        {main.map(Item)}
        {!!finance.length && (
          <div>
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
              className={`hidden ${wide ? 'xl:flex' : ''} w-full h-11 rounded-xl px-3 items-center gap-3 text-[14px] text-foreground/70 hover:bg-neutral/[0.04]`}>
              <Wallet size={20} strokeWidth={1.75} />
              <span>Finance</span>
              <ChevronDown size={16} className={`ml-auto transition-transform ${open ? '' : '-rotate-90'}`} />
            </button>
            <div className={`space-y-1 ${wide ? 'xl:ml-5 xl:pl-3 xl:border-l xl:border-border' : ''} ${open ? '' : wide ? 'xl:hidden' : ''}`}>
              {finance.map(Item)}
            </div>
          </div>
        )}
        {!!profile.length && <div className="pt-3 mt-3 border-t border-border">{profile.map(Item)}</div>}
      </nav>
      <div className="shrink-0 p-3">
        <button type="button" aria-label={wide ? "Collapse sidebar" : "Expand sidebar"} onClick={() => setCollapsed?.(!collapsed)}
          className={`hidden xl:flex w-full h-11 rounded-xl px-3 items-center gap-3 text-[14px] text-foreground/70 hover:bg-neutral/[0.04]`}>
          {wide ? <PanelLeftClose size={20} strokeWidth={1.75} /> : <PanelLeftOpen size={20} strokeWidth={1.75} />}
          {wide && <span>Collapse sidebar</span>}
        </button>
      </div>
    </aside>
  );
}
