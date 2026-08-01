import { prisma } from '@/lib/db';
import { handler, requireUser } from '@/lib/api';
import { ORDER_INCLUDE, reopenOrder } from '@/lib/orders';
import { broadcastService } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('pos.reopen_order');

    const order = await prisma.$transaction(async (tx) => {
      await reopenOrder(tx, id, user.id);
      return tx.order.findUniqueOrThrow({ where: { id }, include: ORDER_INCLUDE });
    });

    broadcastService('orders:changed', { reason: 'order-reopened', orderId: id });
    broadcastService('tables:changed', { tableId: order.tableId ?? undefined });
    broadcastService('dashboard:changed', { reason: 'reopen' });
    return { order };
  });
}
