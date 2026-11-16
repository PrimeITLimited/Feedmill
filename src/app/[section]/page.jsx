import { notFound, redirect } from 'next/navigation';
import Dashboard from '../../components/dashboard/Dashboard';
import { currentUser } from '../../lib/auth';
import { dashboardData } from '../../lib/queries';

export const dynamic = 'force-dynamic';

const staffSections = [
  'dashboard',
  'users',
  'products',
  'orders',
  'payments',
  'stats',
  'profile',
];
const customerSections = [
  'dashboard',
  'products',
  'orders',
  'payments',
  'history',
  'profile',
];

export default async function SectionPage({ params }) {
  const { section } = await params;
  const user = await currentUser();
  if (!user) redirect('/');

  const staff = ['admin', 'moderator'].includes(user.role);
  if (!(staff ? staffSections : customerSections).includes(section)) notFound();

  return (
    <Dashboard
      initial={await dashboardData(user)}
      initialTab={section === 'dashboard' ? 'overview' : section}
    />
  );
}
