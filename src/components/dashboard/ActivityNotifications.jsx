'use client';
import { useEffect, useRef, useState } from 'react';
import { Bell, Check, X } from 'lucide-react';

export default function ActivityNotifications({ onNavigate, onCountsChange }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const panel = useRef(null);
  const lastCounts = useRef(onCountsChange);
  useEffect(() => { lastCounts.current = onCountsChange; }, [onCountsChange]);
  useEffect(() => {
    const sections = ['users', 'products', 'orders', 'payments', 'profile'];
    const counts = Object.fromEntries(sections.map((section) => [section, items.filter((item) => item.section === section && item.unread).length]));
    lastCounts.current?.(counts);
  }, [items]);
  useEffect(() => {
    let active = true;
    let timer;
    const poll = async () => {
      try {
        const response = await fetch('/api/activity-notifications', { cache: 'no-store' });
        if (response.ok) {
          const result = await response.json();
          if (active) setItems(result.notifications || []);
        }
      } catch { /* Keep the dashboard functional if offline. */ }
      finally { if (active) timer = setTimeout(poll, 3000); }
    };
    poll();
    return () => { active = false; clearTimeout(timer); };
  }, []);
  useEffect(() => {
    if (!open) return;
    const close = (event) => { if (!panel.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  const unread = items.filter((item) => item.unread).length;
  async function read(section) {
    try {
      const response = await fetch('/api/activity-notifications', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ section }),
      });
      if (!response.ok) return;
      setItems((previous) => previous.map((item) => item.section === section ? { ...item, unread: false } : item));
    } catch { /* Retry on the next interaction. */ }
  }
  return (
    <div ref={panel} className="relative z-50">
      <button type="button" title="Notifications" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen((value) => !value)} className="relative w-10 h-10 rounded-full flex items-center justify-center bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-white">
        <Bell size={20} />
        {unread > 0 && <span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">{unread > 20 ? '20+' : unread}</span>}
      </button>
      {open && <div className="absolute right-0 top-12 w-[min(360px,calc(100vw-28px))] max-h-[420px] overflow-y-auto rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#222329] text-gray-900 dark:text-white shadow-2xl p-3">
        <div className="flex items-center justify-between px-2 pb-3"><strong className="text-sm">Notifications</strong><button type="button" aria-label="Close notifications" onClick={() => setOpen(false)}><X size={17} /></button></div>
        {items.length === 0 ? <p className="text-xs text-gray-400 px-2 py-5 text-center">No new notifications</p> : items.map((item) => <button type="button" key={item.id} onClick={async () => { await read(item.section); setOpen(false); onNavigate?.(item.section); }} className={`w-full text-left rounded-xl p-3 mb-1 flex items-start gap-2 hover:bg-gray-100 dark:hover:bg-white/10 ${item.unread ? 'bg-blue-50 dark:bg-white/5' : ''}`}>
          <span className="flex-1"><span className="block text-xs font-semibold capitalize">{item.section}</span><span className="block text-xs mt-1">{item.message}</span><span className="block text-[10px] text-gray-400 mt-1">{new Date(item.createdAt).toLocaleString()}</span></span>
          {item.unread ? <span className="mt-2 h-2.5 w-2.5 rounded-full bg-red-600 shrink-0" /> : <Check size={14} className="text-gray-400 shrink-0" />}
        </button>)}
      </div>}
    </div>
  );
}
