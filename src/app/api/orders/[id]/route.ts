import { prisma } from '@/lib/db';
import { conflict, handler, notFound, parseBody, requireUser } from '@/lib/api';
import { orderUpdateSchema } from '@/lib/validators';
import { ORDER_INCLUDE, logOrderEvent, syncTableStatus } from '@/lib/orders';
import { broadcastService } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    await requireUser('pos.use');
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        ...ORDER_INCLUDE,
        events: {
          orderBy: { createdAt: 'desc' },
          take: 40,
          include: { user: { select: { id: true, name: true } } },
        },
      },
    });
    if (!order) throw notFound('Cuenta no encontrada');
    return { order };
  });
}

export async function PATCH(req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('pos.use');
    const data = await parseBody(req, orderUpdateSchema);

    const current = await prisma.order.findUnique({ where: { id } });
    if (!current) throw notFound('Cuenta no encontrada');
    if (current.status === 'CLOSED') throw conflict('La cuenta está cerrada');

    const order = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({ where: { id }, data });
      if (data.status && data.status !== current.status) {
        await logOrderEvent(tx, id, user.id, 'order.status', `Estado → ${data.status}`);
      }
      await syncTableStatus(tx, updated.tableId);
      return tx.order.findUniqueOrThrow({ where: { id }, include: ORDER_INCLUDE });
    });

    broadcastService('orders:changed', { reason: 'order-updated', orderId: id });
    broadcastService('tables:changed', { reason: 'order-updated', tableId: order.tableId ?? undefined });
    return { order };
  });
}

/** Anula una cuenta entera (sólo si no tiene consumos entregados). */
export async function DELETE(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('pos.use');

    const order = await prisma.order.findUnique({ where: { id }, include: { items: true } });
    if (!order) throw notFound('Cuenta no encontrada');
    if (order.status === 'CLOSED') throw conflict('La cuenta ya está cerrada');
    if (order.items.some((i) => i.status === 'DELIVERED')) {
      throw conflict('La cuenta tiene productos ya entregados: cerrala en lugar de anularla');
    }

    await prisma.$transaction(async (tx) => {
      await tx.orderItem.updateMany({
        where: { orderId: id, status: { not: 'CANCELLED' } },
        data: { status: 'CANCELLED' },
      });
      await tx.ticket.updateMany({
        where: { orderId: id, status: { notIn: ['DELIVERED', 'CANCELLED'] } },
        data: { status: 'CANCELLED' },
      });
      await tx.order.update({
        where: { id },
        data: { status: 'CANCELLED', closedAt: new Date(), closedById: user.id, total: 0, subtotal: 0 },
      });
      await logOrderEvent(tx, id, user.id, 'order.cancelled', 'Cuenta anulada');
      await syncTableStatus(tx, order.tableId);
    });

    broadcastService('orders:changed', { reason: 'order-cancelled', orderId: id });
    broadcastService('tickets:changed', { reason: 'order-cancelled', orderId: id });
    broadcastService('tables:changed', { tableId: order.tableId ?? undefined });
    return { ok: true };
  });
}
