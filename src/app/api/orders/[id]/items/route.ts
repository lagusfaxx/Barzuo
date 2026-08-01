import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { addItemsSchema } from '@/lib/validators';
import { addItemsToOrder, ORDER_INCLUDE } from '@/lib/orders';
import { broadcastService } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

/** Agrega productos al borrador de la cuenta (todavía no salen a estaciones). */
export async function POST(req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('pos.use');
    const { items } = await parseBody(req, addItemsSchema);

    const order = await prisma.$transaction(async (tx) => {
      await addItemsToOrder(tx, id, items, user.id);
      return tx.order.findUniqueOrThrow({ where: { id }, include: ORDER_INCLUDE });
    });

    broadcastService('orders:changed', { reason: 'items-added', orderId: id });
    return { order };
  });
}
