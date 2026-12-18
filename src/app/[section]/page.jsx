import { notFound, redirect } from 'next/navigation';
import Dashboard from '../../components/dashboard/Dashboard';
import MarketerPortal from '../../components/marketer/MarketerPortal';
import { marketerSummary } from '../../lib/marketer-queries';
import { currentUser } from '../../lib/auth';
import { dashboardData } from '../../lib/queries';
import { erpSnapshot } from '../erp/actions';

export const dynamic = 'force-dynamic';

const staffSections = ['dashboard','users','products','orders','payments','ledger','deliveries','invoices','profile'];
const customerSections = ['dashboard','products','cart','orders','invoices','payments','ledger','profile'];

export default async function SectionPage({ params }) {
  const { section } = await params;
  const user = await currentUser();
  if (!user) redirect('/');

  if(user.role==='marketer'){
    if(!['dashboard','users','customer-sales','profile'].includes(section))notFound();
    return <MarketerPortal initial={await marketerSummary(user.id)} section={section}/>;
  }
  if(!['admin','moderator','dealer','mill'].includes(user.role))notFound();
  const staff = ['admin', 'moderator'].includes(user.role);
  if (!(staff ? [...staffSections,...(user.role==='admin'?['marketers']:[])] : customerSections).includes(section)) notFound();

  return (
    <Dashboard
      initial={await dashboardData(user)}
      operations={['ledger','deliveries','invoices','payments'].includes(section) ? await erpSnapshot() : null}
      initialTab={section === 'dashboard' ? 'overview' : section}
    />
  );
}
