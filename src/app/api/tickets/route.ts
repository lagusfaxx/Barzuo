import { z } from 'zod';
import type { Prisma, Station } from '@prisma/client';
import { prisma } from '@/lib/db';
import { forbidden, handler, parseQuery, requireUser } from '@/lib/api';
import { can } from '@/lib/rbac';
import { TICKET_INCLUDE } from '@/lib/tickets';

export const dynamic = 'force-dynamic';

const query = z.object({
  station: z.enum(['KITCHEN', 'BAR']),
  /** Incluir entregadas de las últimas horas (histórico corto del KDS) */
  history: z.enum(['true', 'false']).optional(),
});

/** Cola de comandas de una estación. Cada estación sólo ve lo suyo. */
export async function GET(req: Request) {
  return handler(async () => {
    const user = await requireUser();
    const { station, history } = parseQuery(req, query);

    const permission = station === 'KITCHEN' ? 'kds.kitchen' : 'kds.bar';
    // El camarero necesita ver el estado de sus comandas desde el POS.
    if (!can(user.role, permission) && !can(user.role, 'pos.use')) throw forbidden();

    const since = new Date(Date.now() - 6 * 60 * 60 * 1000);
    const where: Prisma.TicketWhereInput = {
      station: station as Station,
      ...(history === 'true'
        ? { createdAt: { gte: since } }
        : { status: { in: ['NEW', 'PREPARING', 'READY'] } }),
    };

    const tickets = await prisma.ticket.findMany({
      where,
      include: TICKET_INCLUDE,
      orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
      take: 120,
    });

    return { tickets };
  });
}
