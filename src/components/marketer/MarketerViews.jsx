'use client';
import {useEffect,useState,useRef} from 'react';
import { Eye, UserPlus, Users, ShoppingBag, Calendar, Plus, ArrowLeftRight } from 'lucide-react';
import {getMarketerCustomer,getMarketerOrder} from '../../app/marketer-actions';
import {saveUser} from '../../app/actions';
import {Modal,Status,money,date,Field,SelectField,Primary,Empty} from '../ui/UI';
import {ListSkeleton,Spinner} from '../ui/Loading';
import {actionFeedback} from '../ui/action-feedback';
import {Card,DataTable,td,SectionHeader,Stat,TableControls} from '../dashboard/DashboardPrimitives';
import {BalanceBarView} from '../dashboard/BalanceChart';
import {OverviewSummary} from '../dashboard/OverviewSection';
import {CustomerPagination,RowActions} from '../dashboard/UsersSection';
import SectionSearch from '../operations/SectionSearch';
import {FormSection,FormActions,useModalFormId} from '../ui/ModalForm';
const count=n=>Number(n||0).toLocaleString('en-BD');
const kg=n=>count((n||0)/1000)+' kg';
export function useListPage(rows){
 const [page,setPage]=useState(1),[limit,setLimit]=useState(5);
 const pages=Math.max(1,Math.ceil(rows.length/limit)),current=Math.max(1,Math.min(page,pages));
 function onPage(next,_replace=false,size=limit){setLimit(size);setPage(Math.max(1,Math.min(next,Math.max(1,Math.ceil(rows.length/size)))));}
 return {catalog:{page:current,pages,total:rows.length,limit},rows:rows.slice((current-1)*limit,current*limit),offset:(current-1)*limit,onPage};
}
export function Metrics({items}){return <div className="grid min-w-0 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">{items.map(([label,value,Icon])=><Stat key={label} label={label} value={value} icon={Icon||Calendar}/>)}</div>}
const revenueSegments = [['revenue','Revenue','var(--color-primary)']];
export function RevenueGraph({months=[]}){
 const [range,setRange]=useState('12'),[active,setActive]=useState(null);
 const monthNow=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7);
 // Retain the existing monthly ranges and explicitly include zero-revenue months.
 const end=(months.at(-1)?.month||'')>monthNow?months.at(-1).month:monthNow;
 const begin=range==='all'?(months[0]?.month||end):new Date(Date.UTC(+end.slice(0,4),+end.slice(5,7)-Number(range),1)).toISOString().slice(0,7);
 const byMonth=new Map(months.map(m=>[m.month,m.revenue]));
 const rows=[];let m=begin;
 for(let n=0;n<1200&&m<=end;n++){
  const revenue=byMonth.get(m)||0;
  rows.push({day:m,total:revenue,revenue});
  m=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),1)).toISOString().slice(0,7);
 }
 return <BalanceBarView
  headline={rows.reduce((n,row)=>n+row.revenue,0)}
  headlineLabel="Revenue in selected period"
  controls={<select aria-label="Revenue period" className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs" value={range} onChange={e=>{setRange(e.target.value);setActive(null)}}><option value="3">Last 3 months</option><option value="6">Last 6 months</option><option value="12">Last 12 months</option><option value="all">All time</option></select>}
  segments={revenueSegments}
  rows={rows}
  active={active}
  setActive={setActive}
  minWidth={Math.max(220,rows.length*35)}
  tickLabel={row=>[new Date(row.day+'-01T12:00:00Z').toLocaleDateString('en',{month:'short',timeZone:'Asia/Dhaka'}),row.day.slice(0,4)]}
  footnote="Relative to the largest monthly attributed revenue in this period (Bangladesh time)."
 />;
}
export function RecentOrders({rows,onOrder}){
 return <div className="space-y-3"><SectionHeader title="Recent orders" subtitle="Latest order activity"/>{rows.length?<DataTable headers={['Order','Customer','Date','Order value','Status','Action']} >{rows.map(o=><tr key={o.id}><td className={td}>{o.order_code}</td><td className={td}>{o.customer||'Assigned customer'}</td><td className={td}>{date(o.created_at)}</td><td className={td}>{money(o.total_cents)}</td><td className={td}><Status value={o.status}/></td><td className={td}><RowActions name={o.order_code} actions={[{label:"View details",icon:Eye,onClick:()=>onOrder(o.id)}]}/></td></tr>)}</DataTable>:<Empty message="No orders yet."/>}</div>
}
export function CustomerSalesTable({customers,onCustomer,showSales=true,search,title,embedded=false,initialSort=showSales?'revenue':'name',onTransfer}){
 const [localQuery,setQuery]=useState(''),[role,setRole]=useState('all'),[sort,setSort]=useState(initialSort);
 const query=search??localQuery;
 const rows=customers.filter(c=>(role==='all'||c.role===role)&&[c.name,c.dealer_code,c.mill_code,c.phone,c.email].some(x=>String(x||'').toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):b[sort]-a[sort]);
 const paged=useListPage(rows);
 useEffect(()=>paged.onPage(1),[query,role,sort]);
 const Wrapper=embedded?'div':Card;
 return <Wrapper className={embedded?'min-w-0':'p-4 sm:p-6 min-w-0'}>
   <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
     <h2 className="font-display font-semibold text-lg">{title||(showSales?'Customer sales':'Customer list')}</h2>
     {search===undefined&&<SectionSearch title="customers" query={query} onSearch={setQuery}/>}
     <TableControls filter={role} setFilter={setRole} options={['all','dealer','mill']} sort={sort} setSort={setSort} sortOptions={showSales?[['revenue','Highest customer sales'],['attributedRevenue','Attributed revenue'],['due','Highest due'],['orders','Most orders'],['bags','Most bags'],['name','Name']]:[['name','Name']]}/>
   </div>
   {paged.rows.length?<DataTable offset={paged.offset} headers={['Customer ID','Customer name','Type','Assigned','Status',...(showSales?['Orders','Bags','Customer sales','Attributed revenue','Due']:[]),'Action']}>
     {paged.rows.map(c=><tr key={c.id}>
       <td className={td}><button type="button" className="font-semibold hover:underline" onClick={()=>onCustomer(c.id)}>{c.dealer_code||c.mill_code||'—'}</button></td>
       <td className={td}><div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary-text">{String(c.name||'?').trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</span><div className="min-w-0"><p className="font-semibold whitespace-nowrap">{c.name}</p><p className="mt-1 text-muted whitespace-nowrap">{c.email||'—'}</p></div></div></td>
       <td className={td}>{c.role==='mill'?'Miller':'Dealer'}</td><td className={td}>{date(c.assigned_at)}</td><td className={td}><Status value={c.status}/></td>
       {showSales&&<><td className={td}>{count(c.orders)}</td><td className={td}>{count(c.bags)}</td><td className={td}>{money(c.revenue)}</td><td className={td}>{money(c.attributedRevenue)}</td><td className={td}>{money(c.due)}</td></>}
       <td className={td}><RowActions name={c.name} actions={[{label:'View details',icon:Eye,onClick:()=>onCustomer(c.id)},...(onTransfer?[{label:'Transfer customer',icon:ArrowLeftRight,onClick:()=>onTransfer(c.id)}]:[])]}/></td>
     </tr>)}
   </DataTable>:<Empty message="No matching customers."/>}
   <div className="mt-5"><CustomerPagination catalog={paged.catalog} onPage={paged.onPage} loading={false}/></div>
 </Wrapper>;
}
export function Overview({data,onCustomer,onOrder,navigate}){
 const s=data.stats;
 const strongest=[...data.customers].sort((a,b)=>b.attributedRevenue-a.attributedRevenue).slice(0,5);
 const introductions=[...data.customers].sort((a,b)=>new Date(b.introduced_at||b.created_at)-new Date(a.introduced_at||a.created_at)).slice(0,5);
 const monthKey=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7);
 const priorKey=new Date(Date.UTC(+monthKey.slice(0,4),+monthKey.slice(5,7)-2,1)).toISOString().slice(0,7);
 const thisRevenue=data.months.find(m=>m.month===monthKey)?.revenue||0,priorRevenue=data.months.find(m=>m.month===priorKey)?.revenue||0;
 const change=priorRevenue>0?((thisRevenue-priorRevenue)/priorRevenue*100).toFixed(1)+'%':'—';
 return <div className="min-w-0">
  <OverviewSummary
    chart={<RevenueGraph months={data.months}/>}
    metrics={[
      ['Total revenue generated',money(s.revenue),'customer-sales',undefined,'Attributed posted sales invoices'],
      ['Current outstanding due',money(s.due),'customer-sales',undefined,'Assigned customers’ outstanding balance'],
      ['Products sold',count(s.bags)+' bags','customer-sales',undefined,'Attributed invoiced products'],
    ]}
    quickSubtitle="Your customer activity"
    quickStats={[
      ['Assigned customers',count(s.customers),Users,'users',undefined,'Current dealers and millers'],
      ['Total attributed orders',count(s.orders),ShoppingBag,null,undefined,'Orders attributed to you'],
      ['Active customers',count(s.active),Users,null,undefined,'Active assigned accounts'],
      ['Pending registrations',count(s.pending),UserPlus,'users',undefined,'Awaiting admin approval'],
    ]}
    navigate={navigate}
  />
  <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
    <Card className="min-w-0 w-full max-w-full p-5 sm:p-6"><RecentOrders rows={data.recentOrders} onOrder={onOrder}/></Card>
    <Card className="min-w-0 w-full max-w-full p-5 sm:p-6">
      <SectionHeader title="Customer performance"/>
      <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-x-6 gap-y-4">
        {[
          ['Total weight sold',kg(s.grams)],
          ['Dealers',count(s.dealers)],
          ['Millers',count(s.millers)],
          ['Latest month sales change',change],
          ['Customers with no orders',count(s.noOrders)],
        ].map(([label,value])=><div key={label} className="min-w-0"><dt className="text-xs text-secondary dark:text-muted">{label}</dt><dd className="text-base font-semibold mt-1 break-words tabular-nums">{value}</dd></div>)}
      </dl>
    </Card>
    <Card className="min-w-0 w-full max-w-full p-5 sm:p-6">
      <SectionHeader title="Top performing current customers"/>
      {strongest.length?<DataTable headers={['Customer ID','Customer','Attributed revenue','Action']}>{strongest.map(c=><tr key={c.id}><td className={td}><button type="button" className="font-semibold hover:underline" onClick={()=>onCustomer(c.id)}>{c.dealer_code||c.mill_code||'—'}</button></td><td className={td}>{c.name}</td><td className={td}>{money(c.attributedRevenue)}</td><td className={td}><RowActions name={c.name} actions={[{label:'View details',icon:Eye,onClick:()=>onCustomer(c.id)}]}/></td></tr>)}</DataTable>:<Empty message="No customers assigned."/>}
    </Card>
    <Card className="min-w-0 w-full max-w-full p-5 sm:p-6">
      <SectionHeader title="Recent introductions"/>
      {introductions.length?<DataTable headers={['Customer','Introduced']}>{introductions.map(c=><tr key={c.id}><td className={td}>{c.name}</td><td className={td}>{date(c.introduced_at||c.created_at)}</td></tr>)}</DataTable>:<Empty message="No current customers."/>}
    </Card>
  </div>
 </div>
}
export function DetailModal({mid,detail,onClose,onOrder}){
 const [data,setData]=useState(null),[error,setError]=useState('');
 useEffect(()=>{let alive=true;setData(null);setError('');(detail.type==='order'?getMarketerOrder(detail.id,mid):getMarketerCustomer(detail.id,mid)).then(r=>{if(alive)setData(r)}).catch(e=>{if(alive)setError('Unable to load this record. It may no longer be assigned to you.')});return()=>{alive=false}},[detail.id,detail.type,mid]);
 return <Modal title={detail.type==='order'?'Order details':'Customer sales details'} onClose={onClose} orderOverview={detail.type==='order'} customerOverview={detail.type==='customer'}>{error?<p role="alert" className="text-danger">{error}</p>:!data?<ListSkeleton/>:detail.type==='order'?<div className="space-y-5"><h3 className="text-xl font-semibold">{data.order.order_code} <Status value={data.order.status}/></h3><p>{date(data.order.created_at)} · {money(data.order.total_cents)}</p><p className="text-sm text-muted">{data.order.delivery_destination}</p><DataTable headers={['Product','Ordered bags','Fulfilled bags','Weight per bag','Unit price']}>{data.items.map(i=><tr key={i.id}>{[i.product_name,i.quantity,i.fulfilled_qty||0,i.bag_size_kg+' kg',money(i.unit_price_cents)].map((v,k)=><td key={k} className={td}>{v}</td>)}</tr>)}</DataTable></div>:<div className="space-y-5"><div><h3 className="text-xl font-semibold">{data.customer.name}</h3><p>{data.customer.dealer_code||data.customer.mill_code} · {data.customer.role}</p><p className="text-xs text-secondary">{data.customer.phone} · {data.customer.address}</p><p className="text-xs text-secondary">Assigned {date(data.assigned_at)}</p></div><Metrics items={[[ 'Customer lifetime sales',money(data.totals.revenue)],['Attributed revenue',money(data.credited.revenue)],['Outstanding due',money(data.totals.due)],['Total orders',count(data.orders)],['Products purchased',count(data.totals.bags)+' bags'],['Total weight',kg(data.totals.grams)]]}/><Card className="p-4 space-y-3"><h3 className="font-semibold">Product purchase breakdown</h3><DataTable headers={['Product','Bags','Weight','Sales']}>{data.products.map(p=><tr key={p.id}><td className={td}>{p.name}</td><td className={td}>{p.bags}</td><td className={td}>{kg(p.grams)}</td><td className={td}>{money(p.revenue)}</td></tr>)}</DataTable>{!data.products.length&&<p className="text-muted">No posted purchases.</p>}</Card><RecentOrders rows={data.recentOrders.map(o=>({...o,customer:data.customer.name}))} onOrder={onOrder}/></div>}</Modal>
}
export function RegistrationForm({onDone}){
 const [f,setF]=useState({role:'dealer',name:'',address:'',owner:'',mobile:'',email:'',username:'',password:'',confirmPassword:''}),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const lock=useRef(false),formId=useModalFormId();
 function change(k,value){setF(old=>({...old,[k]:value}));}
 async function submit(e){e.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setError('');try{const r=await actionFeedback(()=>saveUser({role:f.role,username:f.username,password:f.password,confirmPassword:f.confirmPassword,dealer_profile:{organization:{name:f.name,address:f.address},owner:{name:f.owner,mobile:f.mobile,email:f.email}}}),{loading:'Submitting registration…',success:'Customer submitted for admin approval'});if(r?.error)setError(r.error);else onDone()}finally{lock.current=false;setBusy(false)}}
 function fields(items){return items.map(([k,label])=><Field key={k} label={label} required={k!=='email'} disabled={busy} type={k.toLowerCase().includes('password')?'password':k==='email'?'email':'text'} autoComplete={k.toLowerCase().includes('password')?'new-password':undefined} value={f[k]} onChange={e=>change(k,e.target.value)}/>);}
 return <form id={formId} onSubmit={submit} className="space-y-5">
  <FormSection title="Customer information" description="The customer cannot sign in before admin approval.">
   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><SelectField label="Customer type" value={f.role} disabled={busy} onChange={e=>change('role',e.target.value)} options={[{label:'Dealer',value:'dealer'},{label:'Miller',value:'mill'}]}/>{fields([['name','Organization name'],['address','Organization address'],['owner','Owner name'],['mobile','Owner mobile'],['email','Owner email (optional)']])}</div>
  </FormSection>
  <FormSection title="Login credentials"><div className="grid grid-cols-1 sm:grid-cols-2 gap-4">{fields([['username','Username'],['password','Password'],['confirmPassword','Confirm password']])}</div></FormSection>
  {error&&<p role="alert" className="text-sm text-danger">{error}</p>}
  <FormActions formId={formId}><Primary disabled={busy}>{busy?<Spinner/>:<Plus size={16}/>}Submit registration</Primary></FormActions>
 </form>
}
