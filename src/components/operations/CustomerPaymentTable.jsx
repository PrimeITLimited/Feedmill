'use client';
import {ListSkeleton} from '../ui/Loading';
import { Wallet as ActionWallet } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { searchCustomerBalances } from '../../app/erp/search';
import SectionSearch from './SectionSearch';
import useTableRoute from './useTableRoute';
import { CustomerPagination } from '../dashboard/UsersSection';
import { Card, DataTable, TableControls, td } from '../dashboard/DashboardPrimitives';
import { money } from '../ui/UI';
export default function CustomerPaymentTable({ onSelect, search, balanceOnly=false, title, description }) {
  const {page,limit,sortBy,change,rawPage,rawLimit,customer,query:urlQuery,status,search:setQuery}=useTableRoute('customers',{legacyBalanceFilter:balanceOnly});
  const query=search??urlQuery;
  const [result,setResult]=useState({rows:[],total:0,page:1,pages:1}),[busy,start]=useTransition(),[error,setError]=useState(''),[fetching,setFetching]=useState(true);
  useEffect(()=>{let active=true;setFetching(true);const timer=setTimeout(()=>start(async()=>{try{const r=await searchCustomerBalances({query,page,limit,status,sortBy,customer});if(active){setResult(r);setError('');if(r.page!==page||(rawPage!==null&&rawPage!==String(page))||(rawLimit!==null&&rawLimit!==String(limit)))change(r.page,true);}}catch(e){if(active)setError(e.message);}finally{if(active)setFetching(false);}}),query?350:0);return()=>{active=false;clearTimeout(timer);};},[query,page,limit,status,sortBy,rawPage,rawLimit,customer]);
  return <Card className="p-4 sm:p-6 min-w-0"><div className="grid grid-cols-1 lg:grid-cols-3 lg:items-center gap-4 mb-5"><div className="min-w-0"><h2 className="font-display font-semibold text-lg">{title}</h2>{description&&<p className="text-xs text-muted mt-1">{description}</p>}</div><SectionSearch title={title} query={query} onSearch={setQuery}/><div className="min-w-0 lg:justify-self-end"><TableControls filter={status} setFilter={value=>change(1,false,limit,value)} options={balanceOnly?['all','due','unadjusted']:[]} sort={sortBy} setSort={value=>change(1,false,limit,status,value)} sortOptions={ [['newest','Newest'],['oldest','Oldest']] }/></div></div>{error&&<p role="alert" className="text-danger text-sm">{error}</p>}{fetching?<ListSkeleton/>:<DataTable offset={(result.page - 1) * (result.limit || 5)} headers={['Customer','Due','Credit',...(!balanceOnly?['Action']:[])]}>{result.rows.map(p=><tr key={p.id}><td className={td}><a href={`/ledger?search=${encodeURIComponent(p.code)}`} className="text-primary-text font-semibold">{p.code} · {p.business_name||p.name}</a></td><td className={td}>{money(p.due||0)}</td><td className={td}>{money(p.unadjusted||0)}</td>{!balanceOnly&&<td className={td}><button className="btn-primary btn-compact" onClick={()=>onSelect(p)}><ActionWallet size={16}/>Record payment</button></td>}</tr>)}</DataTable>}{!result.rows.length&&!busy&&!fetching&&!error&&<p className="text-center py-5 text-muted">No customers found.</p>}<div className="mt-5"><CustomerPagination catalog={{...result,limit}} onPage={change} loading={busy||fetching}/></div></Card>;
}
