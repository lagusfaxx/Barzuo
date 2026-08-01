import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { can } from '@/lib/rbac';
import { prisma } from '@/lib/db';
import { OrderScreen } from '@/components/pos/OrderScreen';

export const dynamic = 'force-dynamic';

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = (await getCurrentUser())!;

  const exists = await prisma.order.findUnique({ where: { id }, select: { id: true } });
  if (!exists) notFound();

  return (
    <OrderScreen
      orderId={id}
      user={{ id: user.id, name: user.name, role: user.role }}
      permissions={{
        close: can(user.role, 'pos.close_order'),
        discount: can(user.role, 'pos.discount'),
        reopen: can(user.role, 'pos.reopen_order'),
        move: can(user.role, 'pos.move_items'),
      }}
    />
  );
}
