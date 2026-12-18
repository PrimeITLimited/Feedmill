'use client';
import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
export default function SectionSearch({ title, query = '', onSearch, compact = false }) {
  const [draft,setDraft]=useState(query);
  useEffect(()=>setDraft(query),[query]);
  const label=title ? `Search ${title}` : 'Quick search';
  return <form role="search" aria-label={label} className={`w-full min-w-0 ${compact&&!title?'':'mx-auto max-w-sm'}`} style={title?{maxWidth:360}:undefined} onSubmit={e=>{e.preventDefault();onSearch(draft.trim());}}>
    <div className="flex min-w-0 items-center gap-1 rounded-full border border-border bg-canvas p-1 focus-within:ring-2 focus-within:ring-primary">
      <input type="text" aria-label={label} placeholder={title?`Search ${title.toLowerCase()}`:'Quick search'} value={draft} onChange={e=>setDraft(e.target.value)} className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none"/>
      {(draft||query)&&<button type="button" aria-label="Clear search" title="Clear search" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary" onClick={()=>{setDraft('');onSearch('');}}><X size={16}/></button>}
      <button type="submit" aria-label="Search" className="btn-primary btn-compact shrink-0 max-sm:w-9 max-sm:px-0"><Search size={15}/><span className="hidden sm:inline">Search</span></button>
    </div>
  </form>;
}
