import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { KdsBoard } from '@/components/kds/KdsBoard';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Comandas de cocina' };

export default async function KitchenPage() {
  const user = (await getCurrentUser())!;
  // Barra no entra a cocina: cada estación ve sólo lo suyo.
  if (!can(user.role, 'kds.kitchen')) redirect('/kds/barra');

  return <KdsBoard station="KITCHEN" user={{ id: user.id, name: user.name, role: user.role }} />;
}
