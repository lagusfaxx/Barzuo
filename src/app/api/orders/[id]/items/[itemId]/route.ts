import { z } from 'zod';
import { prisma } from '@/lib/db';
import { badRequest, conflict, handler, notFound, parseBody, requireUser } from '@/lib/api';
import { updateItemSchema } from '@/lib/validators';
import { cancelItem, logOrderEvent, ORDER_INCLUDE, recalcOrderTotals } from '@/lib/orders';
import { broadcastService } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string; itemId: string }> };

/** Sólo se editan líneas en borrador; lo enviado a estación es inmutable. */
export async function PATCH(req: Request, { params }: Params) {
  return handler(async () => {
    const { id, itemId } = await params;
    const user = await requireUser('pos.use');
    const data = await parseBody(req, updateItemSchema);

    const item = await prisma.orderItem.findUnique({ where: { id: itemId } });
    if (!item || item.orderId !== id) throw notFound('Producto no encontrado en la cuenta');
    if (item.status !== 'DRAFT') {
      throw conflict('El producto ya fue enviado a cocina/barra: anulalo si hubo un error');
    }

    const order = await prisma.$transaction(async (tx) => {
      await tx.orderItem.update({ where: { id: itemId }, data });
      await logOrderEvent(tx, id, user.id, 'item.updated', `Modificado: ${item.nameSnapshot}`);
      await recalcOrderTotals(tx, id);
      return tx.order.findUniqueOrThrow({ where: { id }, include: ORDER_INCLUDE });
    });

    broadcastService('orders:changed', { reason: 'item-updated', orderId: id });
    return { order };
  });
}

const deleteQuery = z.object({ reason: z.string().max(240).optional() });

export async function DELETE(req: Request, { params }: Params) {
  return handler(async () => {
    const { id, itemId } = await params;
    const user = await requireUser('pos.use');
    const { reason } = deleteQuery.parse(
      Object.fromEntries(new URL(req.url).searchParams.entries()),
    );

    const item = await prisma.orderItem.findUnique({ where: { id: itemId } });
    if (!item || item.orderId !== id) throw badRequest('El producto no pertenece a esta cuenta');

    const order = await prisma.$transaction(async (tx) => {
      await cancelItem(tx, itemId, user.id, reason ?? null);
      return tx.order.findUniqueOrThrow({ where: { id }, include: ORDER_INCLUDE });
    });

    broadcastService('orders:changed', { reason: 'item-removed', orderId: id });
    if (item.status !== 'DRAFT') {
      broadcastService('tickets:changed', { reason: 'item-cancelled', station: item.station });
    }
    return { order };
  });
}
