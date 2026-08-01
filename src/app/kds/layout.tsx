import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { canAny } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Comandas',
  robots: { index: false, follow: false },
};

export default async function KdsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/kds/cocina');
  if (!canAny(user.role, ['kds.kitchen', 'kds.bar'])) redirect('/login');

  return <div className="min-h-dvh bg-ink">{children}</div>;
}
