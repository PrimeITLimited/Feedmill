'use client';
import {useEffect,useState,useRef} from 'react';
import {Eye,Pencil,ContactRound,Clock3} from 'lucide-react';
import {getMarketerAdmin,getMarketerOverview,reviewRegistration,reassignCustomer} from '../../app/marketer-actions';
import {Modal,Status,money,date,SelectField,Primary,Empty} from '../ui/UI';
import {Card,DataTable,td} from '../dashboard/DashboardPrimitives';
import {CustomerPagination,RowActions} from '../dashboard/UsersSection';
import {Secondary} from '../ui/Button';
import {FormSection,FormActions,useModalFormId,modalInput} from '../ui/ModalForm';
import SectionSearch from '../operations/SectionSearch';
import {ListSkeleton,Spinner} from '../ui/Loading';
import {actionFeedback} from '../ui/action-feedback';
import {UserForm} from '../forms/UserForm';
import {ProfileAvatar} from '../forms/ModeratorPhoto';
import {CustomerSalesTable,DetailModal,RecentOrders,useListPage} from './MarketerViews';
import {Metrics as DetailMetrics,Section as DetailSection} from '../dashboard/DashboardUserDetailsContent';

function activeOptions(marketers,exclude){return marketers.filter(m=>m.status==='active'&&m.id!==exclude).map(m=>({value:String(m.id),label:m.name+' · '+m.employee_id}));}
function ReviewForm({record,marketers,onDone}){
 const [mid,setMid]=useState(marketers.some(m=>m.id===record.introduced_by&&m.status==='active')?String(record.introduced_by):''),[reason,setReason]=useState(''),[decision,setDecision]=useState(null),[error,setError]=useState('');
 const busy=decision!==null;
 const lock=useRef(false);
 async function review(approve){if(lock.current)return;if(!approve&&!reason.trim()){setError('Enter a rejection reason');return}lock.current=true;setDecision(approve);try{const r=await actionFeedback(()=>reviewRegistration({id:record.id,approve,marketer_id:mid||null,reason}),{success:approve?'Customer approved':'Registration rejected'});if(r?.error)setError(r.error);else onDone()}finally{setDecision(null);lock.current=false}}
 if(record.status!=='pending_approval')return <FormSection title="Customer registration"><p className="font-semibold">{record.name} · {record.dealer_code||record.mill_code}</p><p className="text-sm text-secondary">{record.role} · {record.phone} · {record.address}</p><p>Introduced by: {marketers.find(m=>m.id===record.introduced_by)?.name||'Unknown'}</p><p><Status value={record.status}/></p><p className="text-sm">Review reason: {record.review_reason||'—'}</p></FormSection>;
 return <div className="space-y-5"><FormSection title="Customer registration"><p className="font-semibold">{record.name} · {record.dealer_code||record.mill_code}</p><p className="text-sm text-secondary">{record.role} · {record.phone} · {record.address}</p><p className="text-sm">Introduced by: {marketers.find(m=>m.id===record.introduced_by)?.name||'Unknown'}</p><SelectField label="Current marketer on approval" value={mid} disabled={busy} onChange={e=>setMid(e.target.value)} options={[{value:'',label:'Unassigned'},...activeOptions(marketers)]}/><label className="block text-sm">Review reason<textarea className={modalInput+' mt-1'} value={reason} disabled={busy} onChange={e=>setReason(e.target.value)}/></label></FormSection>{error&&<p role="alert" className="text-sm text-danger">{error}</p>}<FormActions><Secondary type="button" disabled={busy} onClick={()=>review(false)}>{decision===false&&<Spinner/>}Reject</Secondary><Primary type="button" disabled={busy} onClick={()=>review(true)}>{decision===true&&<Spinner/>}Approve</Primary></FormActions></div>;
}
function AssignForm({data,onDone,customerId}){
 const [cid,setCid]=useState(customerId?String(customerId):''),[mid,setMid]=useState(''),[reason,setReason]=useState(''),[query,setQuery]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const prior=data.assignments.find(a=>a.customer_id===Number(cid)),formId=useModalFormId();
 const matches=data.customers.filter(c=>[c.name,c.dealer_code,c.mill_code].some(x=>String(x||'').toLowerCase().includes(query.toLowerCase())));
 async function submit(e){e.preventDefault();if(busy)return;setBusy(true);try{const r=await actionFeedback(()=>reassignCustomer({customer_id:cid,marketer_id:mid,expected_assignment_id:prior?.id??null,reason}),{success:'Customer assignment updated'});if(r?.error)setError(r.error);else onDone()}finally{setBusy(false)}}
 // A search form must not nest inside a submit form.
 return <div className="space-y-5"><SectionSearch title="customers" query={query} onSearch={value=>{setQuery(value);setCid('');setMid('')}}/><form id={formId} onSubmit={submit} className="space-y-5"><FormSection title="Customer assignment"><SelectField label="Customer" required disabled={busy} value={cid} onChange={e=>{setCid(e.target.value);setMid('')}} options={[{value:'',label:'Choose customer'},...matches.map(c=>({value:String(c.id),label:c.name+' · '+(c.dealer_code||c.mill_code)}))]}/><p className="text-sm">Current marketer: {data.marketers.find(m=>m.id===prior?.marketer_id)?.name||'Unassigned'}</p><SelectField label="Assign to" value={mid} required disabled={busy} onChange={e=>setMid(e.target.value)} options={[{value:'',label:'Choose marketer'},...activeOptions(data.marketers,prior?.marketer_id)]}/><label className="text-sm block">Reason<textarea className={modalInput+' mt-1'} required disabled={busy} value={reason} onChange={e=>setReason(e.target.value)}/></label></FormSection>{error&&<p role="alert" className="text-sm text-danger">{error}</p>}<FormActions formId={formId}><Primary disabled={busy}>{busy&&<Spinner/>}Save assignment</Primary></FormActions></form></div>;
}

const count=n=>Number(n||0).toLocaleString('en-BD');
const kg=n=>count((n||0)/1000)+' kg';
const matchesQuery=(query,...fields)=>fields.some(value=>String(value??'').toLowerCase().includes(query.trim().toLowerCase()));

function RegistrationReviewTable({rows,marketers,onReview,initialStatus='all',showIntroducer=true}){
 const [query,setQuery]=useState(''),[status,setStatus]=useState(initialStatus);
 const filtered=rows.filter(c=>{
  const m=marketers.find(m=>m.id===c.introduced_by);
  return (status==='all'||c.status===status)&&matchesQuery(query,c.name,c.dealer_code,c.mill_code,c.email,c.phone,c.role,c.role==='mill'?'Miller':'Dealer',c.status,c.status?.replaceAll('_',' '),c.review_reason,m?.name,m?.employee_id);
 });
 const list=useListPage(filtered);
 return <div className="min-w-0">
  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
   <h2 className="font-display font-semibold text-lg">Customer registration review</h2>
   <div className="w-full lg:max-w-sm min-w-0"><SectionSearch title="registrations" query={query} onSearch={value=>{setQuery(value);list.onPage(1)}} compact/></div>
   <select aria-label="Registration status" value={status} onChange={e=>{setStatus(e.target.value);list.onPage(1)}} className="rounded-xl border border-border dark:border-white/10 bg-white dark:bg-control-dark px-3 py-2 text-xs">
    <option value="all">All statuses</option><option value="pending_approval">Pending approval</option><option value="rejected">Rejected</option>
   </select>
  </div>
  {list.rows.length?<DataTable offset={list.offset} headers={['Customer ID','Customer',...(showIntroducer?['Introducer']:[]),'Type','Submitted','Status','Review reason','Action']}>
   {list.rows.map(c=><tr key={c.id}>
    <td className={td}>{c.dealer_code||c.mill_code||'—'}</td><td className={td}>{c.name}</td>
    {showIntroducer&&<td className={td}>{marketers.find(m=>m.id===c.introduced_by)?.name||'—'}</td>}
    <td className={td}>{c.role==='mill'?'Miller':'Dealer'}</td><td className={td}>{date(c.created_at)}</td><td className={td}><Status value={c.status}/></td><td className={td}>{c.review_reason||'—'}</td>
    <td className={td}>{c.status==='pending_approval'?<Primary type="button" className="btn-compact" onClick={()=>onReview(c)}>Review</Primary>:<Secondary type="button" className="btn-compact" onClick={()=>onReview(c)}>View details</Secondary>}</td>
   </tr>)}
  </DataTable>:<Empty message="No matching registrations."/>}
  <div className="mt-5"><CustomerPagination catalog={list.catalog} onPage={list.onPage} loading={false}/></div>
 </div>;
}

const customerScopes={
 all:{label:'All assigned customers',matches:()=>true},
 active:{label:'Active customers',matches:c=>c.status==='active'},
 dealer:{label:'Dealers',matches:c=>c.role==='dealer'},
 mill:{label:'Millers',matches:c=>c.role==='mill'},
 due:{label:'Customers with outstanding due',matches:c=>c.due>0},
 noOrders:{label:'Customers with no orders',matches:c=>!c.orders},
};

function MarketerDetail({mid,...props}){
 const [data,setData]=useState(null),[error,setError]=useState('');
 useEffect(()=>{let live=true;setData(null);setError('');getMarketerOverview(mid).then(x=>{if(live)setData(x)}).catch(()=>{if(live)setError('Unable to load marketer')});return()=>{live=false}},[mid]);
 if(error)return <p role="alert" className="text-danger">{error}</p>;
 if(!data||data.marketer.id!==mid)return <ListSkeleton label="Loading marketer details…"/>;
 return <MarketerDetailContent key={mid} mid={mid} data={data} {...props}/>;
}

export function MarketerDetailContent({mid,data,onCustomer,onOrder,onReview,onTransfer,marketers,registrationRecords,initialFocus}){
 const [customerView,setCustomerView]=useState({scope:'all',revision:0});
 const [reviewView,setReviewView]=useState({status:initialFocus==='review'?'pending_approval':'all',revision:0});
 const sections=useRef({});
 const months=useListPage([...data.months].reverse());
 const history=useListPage(data.history);
 function jump(key){const target=sections.current[key];if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}}
 useEffect(()=>{if(data&&initialFocus){const frame=requestAnimationFrame(()=>jump(initialFocus));return()=>cancelAnimationFrame(frame)}},[data,initialFocus]);
 function openCustomers(scope){setCustomerView(v=>({scope,revision:v.revision+1}));jump('customers')}
 function openPending(){setReviewView(v=>({status:'pending_approval',revision:v.revision+1}));jump('review')}
 const m=data.marketer,s=data.stats;
 const scoped=customerScopes[customerView.scope];
 const assigned=data.customers.filter(scoped.matches);
 const registrations=data.registrations.map(c=>({...registrationRecords.find(r=>r.id===c.id),...c,introduced_by:mid}));
 const strongest=[...data.customers].sort((a,b)=>b.attributedRevenue-a.attributedRevenue).slice(0,5);
 const introductions=data.customers.filter(c=>c.introduced_by===mid).sort((a,b)=>new Date(b.introduced_at||b.created_at)-new Date(a.introduced_at||a.created_at)).slice(0,5);
 const monthKey=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7);
 const priorKey=new Date(Date.UTC(+monthKey.slice(0,4),+monthKey.slice(5,7)-2,1)).toISOString().slice(0,7);
 const thisRevenue=data.months.find(x=>x.month===monthKey)?.revenue||0,priorRevenue=data.months.find(x=>x.month===priorKey)?.revenue||0;
 const change=priorRevenue>0?((thisRevenue-priorRevenue)/priorRevenue*100).toFixed(1)+'%':'—';
 const viewCustomer=c=>[
  {label:'View details',icon:Eye,onClick:()=>onCustomer(c.id)},
 ];
 const registerSection=(key)=>node=>{sections.current[key]=node};
 return <div className="space-y-5 lg:space-y-6 min-w-0">
  <section className="rounded-card border border-border bg-surface p-5 sm:p-7 space-y-7">
   <div className="flex items-center gap-4 flex-wrap">
    <ProfileAvatar value={m.photo}/><div className="min-w-0 flex-1"><h4 className="text-2xl sm:text-3xl font-semibold tracking-tight break-words">{m.name}</h4><p className="text-sm text-secondary">{m.employee_id} · {m.designation||'Marketer'}</p></div><Status value={m.status}/>
   </div>
   <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 border-t border-border pt-6">
    {[[ContactRound,'Contact information',[['Email',m.email],['Phone',m.phone],['Address',m.address]]],[Clock3,'Account activity',[['Joined',date(m.created_at)],['Username',m.username],['Original introductions',count(s.introductions)]]]].map(([Icon,title,fields])=><div key={title} className="min-w-0 rounded-2xl bg-canvas p-5 space-y-5"><h5 className="flex items-center gap-2 font-semibold"><Icon size={18}/>{title}</h5><dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">{fields.map(([k,v])=><div key={k} className="min-w-0"><dt className="text-xs text-secondary">{k}</dt><dd className="text-sm font-medium break-words mt-1">{v||'—'}</dd></div>)}</dl></div>)}
   </div>
  </section>
  <DetailSection title="Sales overview"><DetailMetrics
   items={[[ 'Total revenue generated',money(s.revenue)],['Current outstanding due',money(s.due)],['Products sold',count(s.bags)+' bags'],['Total weight sold',kg(s.grams)],['Total attributed orders',count(s.orders)],['Latest month sales change',change]]}
   actions={{'Total revenue generated':()=>jump('revenue'),'Current outstanding due':()=>openCustomers('due'),'Products sold':()=>jump('revenue'),'Total weight sold':()=>jump('revenue'),'Total attributed orders':()=>jump('orders'),'Latest month sales change':()=>jump('revenue')}}/>
   <p className="text-xs text-secondary">Revenue and products are attributed posted sales. Outstanding due is for current assigned customers. Recent orders below are limited to current assigned customers.</p>
  </DetailSection>
  <DetailSection title="Customer overview"><DetailMetrics
   items={[[ 'Assigned customers',count(s.customers)],['Active customers',count(s.active)],['Pending registrations',count(s.pending)],['Dealers',count(s.dealers)],['Millers',count(s.millers)],['Customers with no orders',count(s.noOrders)]]}
   actions={{'Assigned customers':()=>openCustomers('all'),'Active customers':()=>openCustomers('active'),'Pending registrations':openPending,'Dealers':()=>openCustomers('dealer'),'Millers':()=>openCustomers('mill'),'Customers with no orders':()=>openCustomers('noOrders')}}/>
  </DetailSection>
  <section ref={registerSection('customers')} tabIndex={-1} className="min-w-0 space-y-3 outline-none">
   {customerView.scope!=='all'&&<div className="flex items-center justify-between gap-3 text-sm"><span className="text-secondary">{scoped.label}</span><Secondary type="button" className="btn-compact" onClick={()=>openCustomers('all')}>Clear filter</Secondary></div>}
   <CustomerSalesTable key={customerView.revision} customers={assigned} title="Assigned customers" embedded initialSort={customerView.scope==='due'?'due':'revenue'} onCustomer={onCustomer} onTransfer={onTransfer}/>
  </section>
  <section ref={registerSection('review')} tabIndex={-1} className="min-w-0 outline-none">
   <RegistrationReviewTable key={reviewView.revision} rows={registrations} marketers={marketers} onReview={onReview} initialStatus={reviewView.status} showIntroducer={false}/>
  </section>
  <section ref={registerSection('orders')} tabIndex={-1} className="min-w-0 outline-none"><RecentOrders rows={data.recentOrders} onOrder={onOrder}/></section>
  <section ref={registerSection('revenue')} tabIndex={-1} className="min-w-0 outline-none">
   <DetailSection title="Monthly attributed sales">
    {months.rows.length?<DataTable offset={months.offset} headers={['Month','Revenue','Bags','Weight']}>{months.rows.map(row=><tr key={row.month}><td className={td}>{row.month}</td><td className={td}>{money(row.revenue)}</td><td className={td}>{count(row.bags)}</td><td className={td}>{kg(row.grams)}</td></tr>)}</DataTable>:<Empty message="No posted sales."/>}
    <CustomerPagination catalog={months.catalog} onPage={months.onPage} loading={false}/>
   </DetailSection>
  </section>
  <DetailSection title="Top performing current customers">
   {strongest.length?<DataTable headers={['Customer ID','Customer','Attributed revenue','Action']}>{strongest.map(c=><tr key={c.id}><td className={td}><button type="button" className="font-semibold hover:underline" onClick={()=>onCustomer(c.id)}>{c.dealer_code||c.mill_code||'—'}</button></td><td className={td}>{c.name}</td><td className={td}>{money(c.attributedRevenue)}</td><td className={td}><RowActions name={c.name} actions={viewCustomer(c)}/></td></tr>)}</DataTable>:<Empty message="No customers assigned."/>}
  </DetailSection>
  <DetailSection title="Recent introductions among current customers">
   {introductions.length?<DataTable headers={['Customer ID','Customer','Introduced','Action']}>{introductions.map(c=><tr key={c.id}><td className={td}>{c.dealer_code||c.mill_code||'—'}</td><td className={td}>{c.name}</td><td className={td}>{date(c.introduced_at||c.created_at)}</td><td className={td}><RowActions name={c.name} actions={viewCustomer(c)}/></td></tr>)}</DataTable>:<Empty message="No current introduced customers."/>}
  </DetailSection>
  <DetailSection title="Assignment history">
   {history.rows.length?<DataTable offset={history.offset} headers={['Customer','Assigned','Ended','Revenue in period','Reason','Action']}>{history.rows.map(a=><tr key={a.id}><td className={td}><button type="button" className="font-semibold hover:underline" onClick={()=>onCustomer(a.customer_id)}>{a.customer?.name||a.customer_id}</button></td><td className={td}>{date(a.assigned_at)}</td><td className={td}>{a.ended_at?date(a.ended_at):'Current'}</td><td className={td}>{money(a.revenue)}</td><td className={td}>{a.end_reason||a.reason}</td><td className={td}><RowActions name={a.customer?.name||String(a.customer_id)} actions={[{label:'View details',icon:Eye,onClick:()=>onCustomer(a.customer_id)}]}/></td></tr>)}</DataTable>:<Empty message="No assignment history."/>}
   <CustomerPagination catalog={history.catalog} onPage={history.onPage} loading={false}/>
  </DetailSection>
 </div>;
}

export default function AdminMarketers(){
 const [data,setData]=useState(null),[error,setError]=useState(''),[modal,setModal]=useState(null),[refresh,setRefresh]=useState(0),[query,setQuery]=useState('');
 useEffect(()=>{let alive=true;setError('');getMarketerAdmin().then(r=>{if(alive)setData(r)}).catch(()=>{if(alive)setError('Unable to load marketers')});return()=>{alive=false}},[refresh]);
 const close=()=>setModal(modal?.returnTo||null);
 const done=()=>{close();setRefresh(n=>n+1)};
 const rows=(data?.marketers||[]).filter(m=>matchesQuery(query,m.name,m.employee_id,m.username,m.email,m.phone,m.designation,m.status));
 const list=useListPage(rows);
 if(error)return <p role="alert" className="text-danger">{error} <button className="btn-secondary btn-compact" onClick={()=>setRefresh(n=>n+1)}>Retry</button></p>;if(!data)return <ListSkeleton label="Loading marketers…"/>;
 const detailTarget=(mid,initialFocus)=>({type:'details',mid,initialFocus});
 return <div className="space-y-5">
  <Card className="p-4 sm:p-6 min-w-0">
   <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
    <h2 className="font-display font-semibold text-lg">Marketers</h2>
    <div className="w-full lg:max-w-sm min-w-0"><SectionSearch title="marketers" query={query} onSearch={value=>{setQuery(value);list.onPage(1)}} compact/></div>
    <Secondary type="button" onClick={()=>setModal({type:'assign'})}>Assign customer</Secondary>
   </div>
   {list.rows.length?<DataTable offset={list.offset} headers={['Employee ID','Name','Status','Current customers','Attributed revenue','Action']}>
    {list.rows.map(m=><tr key={m.id}><td className={td}><button type="button" className="font-semibold hover:underline" onClick={()=>setModal(detailTarget(m.id))}>{m.employee_id}</button></td><td className={td}><div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full overflow-hidden bg-primary/15 font-semibold text-primary-text">{m.photo?<img src={m.photo} alt="" className="h-full w-full object-cover"/>:String(m.name||'?').trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</span><div><p className="font-semibold">{m.name}</p><p className="mt-1 text-muted">{m.username}</p></div></div></td><td className={td}><Status value={m.status}/></td><td className={td}>{m.assigned}</td><td className={td}>{money(m.revenue)}</td><td className={td}><RowActions name={m.name} actions={[{label:'View details',icon:Eye,onClick:()=>setModal(detailTarget(m.id))},{label:'Edit marketer',icon:Pencil,onClick:()=>setModal({type:'edit',record:m})}]}/></td></tr>)}
   </DataTable>:<Empty message="No marketers found."/>}
   <div className="mt-5"><CustomerPagination catalog={list.catalog} onPage={list.onPage} loading={false}/></div>
  </Card>
  <Card className="p-4 sm:p-6 min-w-0"><RegistrationReviewTable rows={data.registrations} marketers={data.marketers} onReview={record=>setModal({type:'review',record})}/></Card>
  {modal?.type==='customer'||modal?.type==='order'?<DetailModal key={modal.type+'-'+modal.id} mid={modal.mid} detail={modal} onClose={()=>setModal(detailTarget(modal.mid))} onOrder={id=>setModal({type:'order',mid:modal.mid,id})}/>:modal&&
   <Modal key={modal.type+'-'+(modal.mid||modal.record?.id||modal.customerId||'')} title={modal.type==='edit'?'Edit marketer':modal.type==='assign'?'Assign or transfer customer':modal.type==='review'?(modal.record.status==='pending_approval'?'Review registration':'Registration details'):'Marketer details'} onClose={close} customerOverview={modal.type==='details'}>
    {modal.type==='edit'?<UserForm item={modal.record} onDone={done}/>:modal.type==='assign'?<AssignForm data={data} customerId={modal.customerId} onDone={done}/>:modal.type==='review'?<ReviewForm record={modal.record} marketers={data.marketers} onDone={done}/>:<MarketerDetail mid={modal.mid} initialFocus={modal.initialFocus} marketers={data.marketers} registrationRecords={data.registrations} onCustomer={id=>setModal({type:'customer',mid:modal.mid,id})} onOrder={id=>setModal({type:'order',mid:modal.mid,id})} onReview={record=>setModal({type:'review',record,returnTo:detailTarget(modal.mid,'review')})} onTransfer={customerId=>setModal({type:'assign',customerId,returnTo:detailTarget(modal.mid,'customers')})}/>}
   </Modal>}
 </div>;
}
