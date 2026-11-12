import { redirect } from 'next/navigation';
import { currentUser } from '../lib/auth';
import Login from '../components/Login';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const user = await currentUser();
  if (user) redirect('/dashboard');
  return <Login />;
}
