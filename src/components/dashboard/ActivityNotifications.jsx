'use client';
import {useEffect,useRef,useState,useCallback} from 'react';
import { Bell,Check,X } from 'lucide-react';
import { Pagination } from './DashboardPrimitives';
import { toast } from 'sonner';
import { ListSkeleton } from '../ui/Loading';
export default function ActivityNotifications({onNavigate,onCountsChange}){
 const [items,setItems]=useState([]),[open,setOpen]=useState(false),[page,setPage]=useState(1),[total,setTotal]=useState(0),[counts,setCounts]=useState({}),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const panel=useRef(null),callback=useRef(onCountsChange),generation=useRef(0);
 useEffect(()=>{callback.current=onCountsChange},[onCountsChange]);
 const fetchPage=useCallback(async(signal,sequence)=>{
  try{const r=await fetch('/api/activity-notifications?page='+page,{cache:'no-store',signal});if(!r.ok)throw Error('Unable to load notifications');const result=await r.json();if(signal?.aborted||sequence!==generation.current)return;setItems(result.notifications||[]);setTotal(result.total||0);if(page>(result.pages||1))setPage(result.pages||1);setCounts(result.counts||{});callback.current?.(result.counts||{});setError('');}
  catch(e){if(!signal?.aborted&&sequence===generation.current)setError(e.message)}
  finally{if(!signal?.aborted&&sequence===generation.current)setLoading(false)}
 },[page]);
 useEffect(()=>{
  let timer,controller,stopped=false;
  async function poll(){if(stopped)return;clearTimeout(timer);controller?.abort();if(document.hidden)return;controller=new AbortController();await fetchPage(controller.signal,++generation.current);if(!stopped)timer=setTimeout(poll,10000);}
  setLoading(true);poll();document.addEventListener('visibilitychange',poll);
  return()=>{stopped=true;controller?.abort();clearTimeout(timer);document.removeEventListener('visibilitychange',poll)};
 },[fetchPage]);
 useEffect(()=>{if(!open)return;const close=e=>{if(!panel.current?.contains(e.target))setOpen(false)};const escape=e=>{if(e.key==='Escape')setOpen(false)};document.addEventListener('pointerdown',close);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',escape)}},[open]);
 const unread=Object.values(counts).reduce((n,v)=>n+v,0);
 async function mark(body,section){if(busy)return;setBusy(true);try{const r=await fetch('/api/activity-notifications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error('Unable to mark notification read');await fetchPage(undefined,++generation.current);if(section){setOpen(false);onNavigate?.(section);}}catch(e){toast.error(e.message)}finally{setBusy(false)}}
 return <div ref={panel} className="relative z-50">
 <button type="button" title="Notifications" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={()=>setOpen(v=>!v)} className="relative w-11 h-11 rounded-xl flex items-center justify-center bg-surface shadow-soft text-foreground/75"><Bell size={20}/>{unread>0&&<span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-button-dark text-white text-[10px] font-bold flex items-center justify-center">{unread>20?'20+':unread}</span>}</button>
 {open&&<div className="fixed right-3 top-16 sm:absolute sm:right-0 sm:top-14 w-[min(360px,calc(100vw-24px))] max-h-[420px] overflow-y-auto rounded-2xl border border-border dark:border-white/10 bg-surface text-foreground dark:text-white shadow-float p-3">
 <div className="flex items-center justify-between px-2 pb-3 gap-2"><strong className="text-sm">Notifications</strong><button disabled={busy||!unread} className="text-xs font-semibold text-primary-text disabled:opacity-40 ml-auto" onClick={()=>mark({all:true})}>Mark all read</button><button aria-label="Close notifications" onClick={()=>setOpen(false)}><X size={17}/></button></div>
 <div>{loading?<ListSkeleton rows={3}/>:error?<p role="alert" className="p-3 text-danger text-sm">{error}</p>:items.length===0?<p className="text-xs text-muted px-2 py-5 text-center">No notifications</p>:items.map(n=><button key={n.id} disabled={busy} onClick={()=>mark({id:n.id},n.section)} className={`w-full text-left rounded-xl p-3 mb-1 flex items-start gap-2 hover:bg-neutral/5 dark:hover:bg-white/10 ${n.unread?'bg-primary/10':''}`}><span className="flex-1"><strong className="block text-xs">{n.title}</strong><span className="block text-xs mt-1">{n.message}</span><span className="block text-[10px] text-muted mt-1">{new Date(n.createdAt).toLocaleString('en-BD',{timeZone:'Asia/Dhaka'})}</span></span>{n.unread?<span className="mt-2 h-2.5 w-2.5 rounded-full bg-primary shrink-0"/>:<Check size={14} className="text-muted shrink-0"/>}</button>)}</div>
 <Pagination page={page} total={total} size={40} onChange={next=>{if(!loading&&!busy)setPage(next)}}/>
 </div>}</div>
}
