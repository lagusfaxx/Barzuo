import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { closeOrderSchema } from '@/lib/validators';
import { closeOrder, ORDER_INCLUDE } from '@/lib/orders';
import { broadcastService } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('pos.close_order');
    const data = await parseBody(req, closeOrderSchema);

    if (data.discount > 0) await requireUser('pos.discount');

    const order = await prisma.$transaction(async (tx) => {
      await closeOrder(tx, id, user.id, data);
      return tx.order.findUniqueOrThrow({ where: { id }, include: ORDER_INCLUDE });
    });

    broadcastService('orders:changed', { reason: 'order-closed', orderId: id });
    broadcastService('tickets:changed', { reason: 'order-closed', orderId: id });
    broadcastService('tables:changed', { tableId: order.tableId ?? undefined });
    broadcastService('dashboard:changed', { reason: 'sale' });
    return { order };
  });
}
