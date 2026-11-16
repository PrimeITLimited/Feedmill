import { redirect } from 'next/navigation';
import Login from '../components/auth/Login';
import { currentUser } from '../lib/auth';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const user = await currentUser();
  if (user) redirect('/dashboard');
  return <Login />;
}
