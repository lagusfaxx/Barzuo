import { prisma } from '@/lib/db';
import { handler, requireUser } from '@/lib/api';
import { ORDER_INCLUDE, sendOrderToStations } from '@/lib/orders';
import { broadcastService } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

/**
 * Envía la comanda: separa el borrador por estación y crea un ticket para
 * cocina y otro para barra según corresponda.
 */
export async function POST(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('pos.use');

    const { order, tickets } = await prisma.$transaction(async (tx) => {
      const result = await sendOrderToStations(tx, id, user.id);
      const updated = await tx.order.findUniqueOrThrow({ where: { id }, include: ORDER_INCLUDE });
      return { order: updated, tickets: result.tickets };
    });

    for (const ticket of tickets) {
      broadcastService('tickets:changed', {
        reason: 'ticket-created',
        station: ticket.station,
        ticketId: ticket.id,
        orderId: id,
      });
    }
    broadcastService('orders:changed', { reason: 'order-sent', orderId: id });
    broadcastService('tables:changed', { tableId: order.tableId ?? undefined });

    return { order, tickets };
  });
}
