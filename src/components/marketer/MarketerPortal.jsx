'use client';
import {useState,useEffect,useTransition,useRef} from 'react';
import {useRouter,usePathname,useSearchParams} from 'next/navigation';
import {LayoutDashboard,Users,ChartNoAxesCombined,UserRound,Plus} from 'lucide-react';
import DesktopSidebar from '../dashboard/DesktopSidebar';
import MobileSidebar from '../dashboard/MobileSidebar';
import TopBar from '../dashboard/TopBar';
import {Card,DataTable,td,SectionHeader} from '../dashboard/DashboardPrimitives';
import {CustomerPagination} from '../dashboard/UsersSection';
import {Status,date,Modal,Primary,Empty} from '../ui/UI';
import {ProfileAvatar} from '../forms/ModeratorPhoto';
import {getMarketerOverview} from '../../app/marketer-actions';
import {Overview,CustomerSalesTable,RegistrationForm,DetailModal,useListPage} from './MarketerViews';
import {actionFeedback} from '../ui/action-feedback';
const tabs=[['overview','Overview',LayoutDashboard],['users','My Customers',Users],['customer-sales','Customer Sales',ChartNoAxesCombined],['profile','Profile',UserRound]];
function Registrations({rows}){
 const list=useListPage(rows);
 return <Card className="p-4 sm:p-6 min-w-0"><SectionHeader title="Registration requests"/>
  {list.rows.length?<DataTable offset={list.offset} headers={['Customer','Type','Submitted','Status','Review reason']}>{list.rows.map(c=><tr key={c.id}><td className={td}>{c.name}</td><td className={td}>{c.role==='mill'?'Miller':'Dealer'}</td><td className={td}>{date(c.created_at)}</td><td className={td}><Status value={c.status}/></td><td className={td}>{c.review_reason||'—'}</td></tr>)}</DataTable>:<Empty message="No pending or rejected applications."/>}
  <div className="mt-5"><CustomerPagination catalog={list.catalog} onPage={list.onPage} loading={false}/></div>
 </Card>;
}
export default function MarketerPortal({initial,section}){
 const router=useRouter(),pathname=usePathname(),params=useSearchParams(),contentRef=useRef(null);
 const [data,setData]=useState(initial),[navigationPending,startNavigation]=useTransition(),[pendingTab,setPendingTab]=useState(null),[refreshPending,startRefresh]=useTransition(),[collapsed,setCollapsed]=useState(false),[mobile,setMobile]=useState(false),[dark,setDark]=useState(false),[counts,setCounts]=useState({}),[modal,setModal]=useState(null);
 useEffect(()=>{setData(initial)},[initial]);
 useEffect(()=>{const saved=localStorage.getItem('millboard-theme');const v=saved==='dark'||saved==='true';setDark(v);document.documentElement.classList.toggle('dark',v)},[]);
 const tab=section==='dashboard'?'overview':section;
 const search=params.get('search')||'';
 function setSearch(next){const p=new URLSearchParams(params.toString());if(next)p.set('search',next);else p.delete('search');p.set('page','1');router.replace(pathname+'?'+p.toString(),{scroll:false});}
 useEffect(()=>{contentRef.current?.scrollTo(0,0)},[tab]);
 function navigate(next){if(navigationPending||!tabs.some(t=>t[0]===next))return;setPendingTab(next);setMobile(false);setModal(null);startNavigation(()=>router.push(next==='overview'?'/dashboard':'/'+next))}
 function theme(){const v=!dark;setDark(v);document.documentElement.classList.toggle('dark',v);localStorage.setItem('millboard-theme',v?'dark':'light')}
 async function refresh(){const r=await actionFeedback(getMarketerOverview,{loading:'Refreshing…',success:'Records refreshed'});if(r&&!r.error)setData(r)}
 function onCustomer(id){setModal({type:'customer',id})}function onOrder(id){setModal({type:'order',id})}
 return <div className="fixed inset-x-0 top-0 h-[100vh] supports-[height:100dvh]:h-[100dvh] w-full overflow-hidden overscroll-none bg-canvas flex">
  <DesktopSidebar navigate={navigate} notificationCounts={counts} tab={tab} tabs={tabs} collapsed={collapsed} setCollapsed={setCollapsed} pendingTab={navigationPending?pendingTab:null}/>
  <div className="flex-1 min-w-0 min-h-0 flex flex-col">
   <TopBar key={tab} user={data.marketer} pageName={tabs.find(t=>t[0]===tab)?.[1]} dark={dark} theme={theme} search={search} setSearch={setSearch} onNavigate={navigate} onCountsChange={setCounts} refreshing={refreshPending} navigationPending={navigationPending} onRefresh={()=>startRefresh(refresh)} showSearch={['users','customer-sales'].includes(tab)} sidebarOpen={mobile} onToggleSidebar={()=>setMobile(v=>!v)} action={['overview','users'].includes(tab)?<Primary type="button" aria-label="Register customer" className="max-sm:w-10 max-sm:px-0" onClick={()=>setModal({type:'register'})}><Plus size={15}/><span className="hidden sm:inline">Register customer</span></Primary>:null}/>
   <main ref={contentRef} aria-busy={navigationPending||refreshPending} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain w-full min-w-0 px-4 sm:px-5 lg:px-5 pb-8 pt-5">
    {tab==='overview'?<Overview data={data} onCustomer={onCustomer} onOrder={onOrder} navigate={navigate}/>:tab==='users'?<div className="space-y-5"><CustomerSalesTable key="customers" customers={data.customers} search={search} onCustomer={onCustomer} showSales={false}/><Registrations rows={data.registrations}/></div>:tab==='customer-sales'?<CustomerSalesTable key="sales" customers={data.customers} search={search} onCustomer={onCustomer}/>:<Card className="p-5 sm:p-8 max-w-2xl"><SectionHeader title="My profile" subtitle="Your registered details are read-only. Contact administration for corrections."/><div className="flex items-center gap-4"><ProfileAvatar value={data.marketer.photo}/><p className="font-semibold">{data.marketer.name} · {data.marketer.employee_id}</p></div><dl className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">{[['Username',data.marketer.username],['Email',data.marketer.email],['Phone',data.marketer.phone],['Address',data.marketer.address],['Joined',date(data.marketer.created_at)]].map(([k,v])=><div key={k} className="rounded-xl bg-canvas p-4"><dt className="text-xs text-secondary">{k}</dt><dd className="mt-1 text-sm font-medium break-words">{v||'—'}</dd></div>)}</dl></Card>}
   </main>
  </div>
  <MobileSidebar mobileSidebarOpen={mobile} setMobileSidebarOpen={setMobile} tabs={tabs} tab={tab} navigate={navigate} notificationCounts={counts} pendingTab={navigationPending?pendingTab:null}/>
  {modal?.type==='register'?<Modal title="Register customer" onClose={()=>setModal(null)}><RegistrationForm onDone={()=>{setModal(null);startRefresh(refresh)}}/></Modal>:modal&&<DetailModal mid={data.marketer.id} detail={modal} onClose={()=>setModal(null)} onOrder={onOrder}/>}
 </div>
}
