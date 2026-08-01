import { prisma } from '@/lib/db';
import { forbidden, handler, notFound, parseBody, requireUser } from '@/lib/api';
import { ticketUpdateSchema } from '@/lib/validators';
import { setTicketStatus } from '@/lib/orders';
import { can } from '@/lib/rbac';
import { broadcastService } from '@/lib/realtime';
import { TICKET_INCLUDE } from '@/lib/tickets';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

/**
 * Avance de estado desde el KDS (o desde el POS al entregar en mesa).
 * El cambio se propaga en tiempo real al camarero y al panel.
 */
export async function PATCH(req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser();
    const data = await parseBody(req, ticketUpdateSchema);

    const ticket = await prisma.ticket.findUnique({ where: { id } });
    if (!ticket) throw notFound('Comanda no encontrada');

    const stationPermission = ticket.station === 'KITCHEN' ? 'kds.kitchen' : 'kds.bar';
    const isStation = can(user.role, stationPermission);
    const isWaiter = can(user.role, 'pos.use');

    // El camarero sólo puede marcar "entregado" al llevarlo a la mesa.
    if (!isStation && !(isWaiter && data.status === 'DELIVERED')) throw forbidden();

    const updated = await prisma.$transaction(async (tx) => {
      if (data.status) await setTicketStatus(tx, id, data.status, user.id);
      if (data.priority !== undefined) {
        await tx.ticket.update({ where: { id }, data: { priority: data.priority } });
      }
      return tx.ticket.findUniqueOrThrow({ where: { id }, include: TICKET_INCLUDE });
    });

    broadcastService('tickets:changed', {
      reason: `ticket-${data.status ?? 'priority'}`.toLowerCase(),
      station: ticket.station,
      ticketId: id,
      orderId: ticket.orderId,
    });
    broadcastService('orders:changed', { reason: 'ticket-updated', orderId: ticket.orderId });
    broadcastService('tables:changed', { reason: 'ticket-updated' });

    return { ticket: updated };
  });
}
