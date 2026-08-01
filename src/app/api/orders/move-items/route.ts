import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { moveItemsSchema } from '@/lib/validators';
import { moveItems, ORDER_INCLUDE } from '@/lib/orders';
import { broadcastService } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

/** Dividir cuenta / mover productos entre cuentas o mesas. */
export async function POST(req: Request) {
  return handler(async () => {
    const user = await requireUser('pos.move_items');
    const data = await parseBody(req, moveItemsSchema);

    const { targetOrderId, moved } = await prisma.$transaction((tx) =>
      moveItems(tx, data, user.id),
    );

    const target = await prisma.order.findUniqueOrThrow({
      where: { id: targetOrderId },
      include: ORDER_INCLUDE,
    });

    broadcastService('orders:changed', { reason: 'items-moved', orderId: targetOrderId });
    broadcastService('tables:changed', { reason: 'items-moved' });
    return { order: target, moved };
  });
}
