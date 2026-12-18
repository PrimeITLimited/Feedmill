'use client';
import { useEffect, useRef, useState } from 'react';
import { Search, Moon, Sun, LogOut, RefreshCw, Pencil, Menu, ChevronDown } from 'lucide-react';
import { actionFeedback } from '../ui/action-feedback';
import { logout } from '../../app/actions';
import ActivityNotifications from './ActivityNotifications';
import SectionSearch from '../operations/SectionSearch';
import { btnIconSoft } from '../ui/Button';
import { Spinner } from '../ui/Loading';

export default function TopBar({ pageName, user, dark, theme, search, setSearch, showSearch, onNavigate, onCountsChange, onRefresh, action, onToggleSidebar, sidebarOpen, refreshing=false, navigationPending=false }) {
  const [menu, setMenu] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => { if (!ref.current?.contains(e.target)) setMenu(false); };
    const escape = (e) => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, [menu]);
  const initials = String(user.name || 'U').split(' ').slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  const avatar = ['moderator','marketer'].includes(user.role) ? user.photo : user.dealer_profile?.owner?.photo;
  const customer = ['dealer','mill'].includes(user.role);
  const p=user.dealer_profile; const required=[p?.organization?.name,p?.organization?.address,p?.organization?.bin,...['name','account_holder_name','account_number','branch','routing_number','swift_code'].map(f=>p?.organization?.bank?.[f]),...['owner','nominee'].flatMap(k=>['name','address','nid','tin','mobile'].map(f=>p?.[k]?.[f]).concat(['name','account_holder_name','account_number','branch','routing_number','swift_code'].map(f=>p?.[k]?.bank?.[f]))),p?.nominee?.relationship,user.username];
  const completion=Math.round(required.filter(Boolean).length/required.length*100);
  const menuItem = 'w-full min-h-10 rounded-xl px-3 flex items-center gap-3 text-[13px] hover:bg-neutral/[0.05]';
  return (
    <header className="relative shrink-0 bg-canvas flex flex-wrap items-center gap-2 sm:gap-3 px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
      <div className="flex items-center gap-2 min-w-0">
        <button type="button" aria-label="Toggle sidebar" aria-expanded={sidebarOpen} aria-busy={navigationPending} onClick={onToggleSidebar} className={`${btnIconSoft} md:hidden shrink-0`}>{navigationPending?<Spinner size={21}/>:<Menu size={21} />}</button>
        <h1 className="text-xl sm:text-2xl lg:text-[28px] font-semibold tracking-tight leading-tight">{pageName}</h1>
      </div>
      <div className={`relative min-w-0 flex-1 max-w-[420px] ${showSearch ? "hidden sm:block" : "hidden"}`}>
        {showSearch && <SectionSearch query={search} onSearch={setSearch} compact/>}
      </div>
      <div className="ml-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2">
        {showSearch && <button type="button" aria-label="Toggle search" aria-expanded={mobileSearch} onClick={() => setMobileSearch(v => !v)} className={`${btnIconSoft} sm:hidden`}><Search size={16} /></button>}
        <button type="button" title="Refresh" aria-label="Refresh" aria-busy={refreshing} disabled={refreshing||navigationPending} onClick={onRefresh} className={btnIconSoft}>{refreshing?<Spinner/>:<RefreshCw size={16} />}</button>
        <ActivityNotifications onNavigate={onNavigate} onCountsChange={onCountsChange} />
        <div ref={ref} className="relative">
          <button type="button" aria-label={customer ? `Profile menu, ${completion}% complete` : 'Profile menu'} aria-expanded={menu} aria-busy={loggingOut} disabled={loggingOut} onClick={() => setMenu(v => !v)} className="h-11 rounded-xl bg-surface shadow-soft px-1.5 lg:pr-3 flex items-center gap-2">
            <span className="relative h-9 w-9 shrink-0 flex items-center justify-center">
              {customer && <svg viewBox="0 0 36 36" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <circle cx="18" cy="18" r="16" fill="none" stroke="currentColor" className="text-muted opacity-20" strokeWidth="2" />
                <circle cx="18" cy="18" r="16" fill="none" stroke="#65a30d" strokeWidth="2" pathLength="100" strokeDasharray={`${completion} 100`} strokeLinecap="round" transform="rotate(-90 18 18)" />
              </svg>}
              <span className="h-7 w-7 rounded-full bg-primary text-on-primary text-[11px] font-semibold flex items-center justify-center">{avatar?<img src={avatar} alt="" className="h-7 w-7 rounded-full object-cover"/>:initials}</span>
            </span>
            <span className="hidden lg:block text-left leading-tight min-w-0 max-w-[150px]">
              <span className="block truncate text-[13px] font-medium">{user.name}</span>
              <span className="block truncate text-[11px] text-muted">{user.email}</span>
            </span>
            {loggingOut?<Spinner size={14}/>:<ChevronDown size={14} className="hidden lg:block text-muted" />}
          </button>
          {menu && (
            <div className="absolute right-0 top-full mt-2 w-56 max-w-[calc(100vw-24px)] rounded-2xl bg-surface shadow-float p-2 z-50 border border-border">
              <div className="lg:hidden px-3 py-2 mb-1 border-b border-border min-w-0">
                <p className="text-sm font-semibold break-words">{user.name}</p>
                <p className="mt-0.5 text-xs text-muted break-all">{user.email}</p>
              </div>
              {customer && <div className="px-3 py-2 mb-1 border-b border-border text-xs text-muted">Profile completion <span className="float-right font-semibold text-[#65a30d]">{completion}%</span></div>}
              <button type="button" onClick={() => { setMenu(false); onNavigate('profile'); }} className={menuItem}><Pencil size={16} /> {customer||user.role==='marketer'?'View profile':'Edit profile'}</button>
              <button type="button" onClick={() => { setMenu(false); theme(); }} className={menuItem}>{dark ? <Sun size={16} /> : <Moon size={16} />} {dark ? 'Light mode' : 'Dark mode'}</button>
              <button type="button" aria-busy={loggingOut} disabled={loggingOut} onClick={async () => { if(loggingOut)return; setLoggingOut(true); setMenu(false); const r=await actionFeedback(logout,{loading:'Signing out…',success:'Signed out',reload:true});if(!r?.error)window.location.reload();else setLoggingOut(false); }} className={`${menuItem} text-danger`}><LogOut size={16} /> Log out</button>
            </div>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {showSearch && mobileSearch && <div className="sm:hidden basis-full min-w-0"><SectionSearch query={search} onSearch={setSearch} compact/></div>}
    </header>
  );
}
