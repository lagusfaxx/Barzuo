import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { KdsBoard } from '@/components/kds/KdsBoard';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Comandas de barra' };

export default async function BarPage() {
  const user = (await getCurrentUser())!;
  if (!can(user.role, 'kds.bar')) redirect('/kds/cocina');

  return <KdsBoard station="BAR" user={{ id: user.id, name: user.name, role: user.role }} />;
}
