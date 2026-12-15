import { notFound, redirect } from 'next/navigation';
import Dashboard from '../../components/dashboard/Dashboard';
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

  const staff = ['admin', 'moderator'].includes(user.role);
  if (!(staff ? staffSections : customerSections).includes(section)) notFound();

  return (
    <Dashboard
      initial={await dashboardData(user)}
      operations={['ledger','deliveries','invoices','payments'].includes(section) ? await erpSnapshot() : null}
      initialTab={section === 'dashboard' ? 'overview' : section}
    />
  );
}
