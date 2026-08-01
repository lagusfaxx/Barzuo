import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { conflict, handler, parseBody, parseQuery, requireUser } from '@/lib/api';
import { orderCreateSchema } from '@/lib/validators';
import { nextOrderCode, ORDER_INCLUDE, syncTableStatus } from '@/lib/orders';
import { broadcastService } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

const ORDER_STATUSES = ['OPEN', 'IN_PROGRESS', 'READY', 'BILL_REQUESTED', 'CLOSED', 'CANCELLED'] as const;

const listQuery = z.object({
  /** Lista separada por comas: OPEN,IN_PROGRESS */
  status: z
    .string()
    .optional()
    .transform((v) =>
      v
        ? v.split(',').filter((s): s is (typeof ORDER_STATUSES)[number] =>
            (ORDER_STATUSES as readonly string[]).includes(s),
          )
        : undefined,
    ),
  tableId: z.string().optional(),
  mine: z.enum(['true', 'false']).optional(),
  take: z.coerce.number().int().min(1).max(200).optional(),
});

export async function GET(req: Request) {
  return handler(async () => {
    const user = await requireUser('pos.use');
    const q = parseQuery(req, listQuery);

    const where: Prisma.OrderWhereInput = {};
    if (q.status?.length) where.status = { in: q.status };
    if (q.tableId) where.tableId = q.tableId;
    if (q.mine === 'true') where.waiterId = user.id;

    const orders = await prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { openedAt: 'desc' },
      take: q.take ?? 50,
    });
    return { orders };
  });
}

/** Abre una cuenta en una mesa. Una mesa puede tener varias cuentas (división). */
export async function POST(req: Request) {
  return handler(async () => {
    const user = await requireUser('pos.use');
    const data = await parseBody(req, orderCreateSchema);

    const table = await prisma.table.findUnique({ where: { id: data.tableId } });
    if (!table || !table.active) throw conflict('La mesa no está disponible');

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          code: await nextOrderCode(tx),
          tableId: data.tableId,
          waiterId: user.id,
          guests: data.guests,
          label: data.label,
          notes: data.notes,
          status: 'OPEN',
        },
      });
      await tx.orderEvent.create({
        data: {
          orderId: created.id,
          userId: user.id,
          type: 'order.opened',
          message: `Cuenta abierta en ${table.label} (${data.guests} comensal/es)`,
        },
      });
      await syncTableStatus(tx, data.tableId);
      return tx.order.findUniqueOrThrow({ where: { id: created.id }, include: ORDER_INCLUDE });
    });

    broadcastService('tables:changed', { reason: 'order-opened', tableId: data.tableId });
    broadcastService('orders:changed', { reason: 'order-opened', orderId: order.id });
    return { order };
  });
}
