import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { can } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'POS · Salón',
  robots: { index: false, follow: false },
};

/** Segunda barrera de autorización, ya contra la base de datos. */
export default async function PosLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/pos');
  if (!can(user.role, 'pos.use')) redirect('/login');

  return <div className="min-h-dvh bg-ink">{children}</div>;
}
