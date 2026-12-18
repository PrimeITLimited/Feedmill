'use client';
import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export const ModalFooterContext = createContext(null);

export function Modal({ title, onClose, children, wide = false, orderOverview = false, customerOverview = false, footerRef }) {
  const [actionFooter, setActionFooter] = useState(null);
  const attachFooter = useCallback(node => { setActionFooter(node); if (footerRef) footerRef(node); }, [footerRef]);
  const sheet = useRef(null), closeRef = useRef(onClose), drag = useRef(null), timer = useRef(null), closing = useRef(false);
  const [mounted, setMounted] = useState(false), [visible, setVisible] = useState(false), [offset, setOffset] = useState(0), [dragging, setDragging] = useState(false);
  closeRef.current = onClose;
  function dismiss() {
    if (closing.current) return;
    closing.current = true;
    drag.current = null;
    setDragging(false);
    setVisible(false);
    timer.current = setTimeout(() => closeRef.current(), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280);
  }
  const dismissRef = useRef(dismiss);
  dismissRef.current = dismiss;
  useEffect(() => { setMounted(true); return () => clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (!mounted) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    let second;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => { setVisible(true); sheet.current?.focus({preventScroll:true}); }); });
    function key(e) {
      const dialogs = document.querySelectorAll('[data-bottom-sheet]');
      if (dialogs[dialogs.length - 1] !== sheet.current) return;
      const menu = sheet.current.parentElement.querySelector('[data-row-actions-menu]');
      if (e.key === 'Escape') { if(menu)return; e.preventDefault(); e.stopPropagation(); dismissRef.current(); }
      if (e.key === 'Tab') {
        const items = Array.from((menu || sheet.current).querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]')).filter(el => el.getClientRects().length && el.tabIndex >= 0);
        if (!items.length) { e.preventDefault(); return; }
        const first = items[0], last = items[items.length - 1];
        if (!items.includes(document.activeElement) || (e.shiftKey && document.activeElement === first) || (!e.shiftKey && document.activeElement === last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      }
    }
    document.addEventListener('keydown', key, true);
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); document.removeEventListener('keydown', key, true); document.body.style.overflow = overflow; if (previous?.isConnected) previous.focus({preventScroll:true}); };
  }, [mounted]);
  function start(e) {
    if (closing.current || !e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id:e.pointerId, y:e.clientY };
    setDragging(true);
  }
  function move(e) { if (drag.current?.id === e.pointerId) setOffset(Math.max(0,e.clientY-drag.current.y)); }
  function finish(e, cancelled = false) {
    if (drag.current?.id !== e.pointerId) return;
    const distance = Math.max(0,e.clientY-drag.current.y);
    drag.current = null;
    setDragging(false);
    if (!cancelled && distance >= Math.min(180, (sheet.current?.offsetHeight || 600)*0.25)) dismiss();
    else setOffset(0);
  }
  if (!mounted) return null;
  const overview = orderOverview || customerOverview;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center isolate" >
      <div aria-hidden="true" onClick={dismiss} className={`absolute inset-0 bg-black/45 backdrop-blur-sm transition-opacity duration-[280ms] motion-reduce:transition-none ${visible?'opacity-100':'opacity-0'}`} />
      <section ref={sheet} data-bottom-sheet role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        className={`relative w-full flex flex-col min-h-0 overflow-hidden rounded-t-[28px] bg-surface dark:bg-dialog-dark shadow-float outline-none ${overview?'h-[94dvh]':'max-h-[94dvh]'} ${dragging?'':'transition-transform duration-[280ms] ease-out motion-reduce:transition-none'}`}
        style={{transform:visible?`translateY(${offset}px)`:'translateY(100%)'}}>
        <header className="shrink-0 border-b border-border px-4 sm:px-8 lg:px-10">
          <button type="button" aria-label="Drag down or press to close dialog" onPointerDown={start} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)} onClick={e=>{if(e.detail===0)dismiss();}} className="flex h-7 w-24 mx-auto items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing rounded-lg focus-visible:outline focus-visible:outline-2"><span className="h-1.5 w-12 rounded-full bg-neutral/30 dark:bg-white/30"/></button>
          <div className="flex items-center justify-between gap-4 pb-3"><h3 className="font-display font-semibold text-xl sm:text-2xl min-w-0 break-words">{title}</h3><button type="button" aria-label="Close dialog" onClick={dismiss} className="h-10 w-10 shrink-0 rounded-full bg-canvas flex items-center justify-center hover:bg-neutral/10 dark:hover:bg-white/10"><X size={20}/></button></div>
        </header>
        <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-contain px-4 sm:px-8 lg:px-10 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className={`mx-auto min-w-0 ${overview?'w-full':wide?'w-full max-w-[1440px]':'w-full max-w-5xl'}`}><ModalFooterContext.Provider value={actionFooter}>{children}</ModalFooterContext.Provider></div>
        </div>
        <div ref={attachFooter} className="empty:hidden shrink-0 border-t border-border bg-surface dark:bg-dialog-dark px-4 sm:px-8 lg:px-10 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"/>
      </section>
    </div>, document.body);
}
