import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { tableSchema } from '@/lib/validators';
import { emitTo, ROOMS } from '@/lib/realtime';
import { toNumber } from '@/lib/utils';

export const dynamic = 'force-dynamic';

/** Plano del salón con el estado en vivo de cada mesa (POS y CMS). */
export async function GET() {
  return handler(async () => {
    await requireUser();

    const tables = await prisma.table.findMany({
      orderBy: [{ zone: { position: 'asc' } }, { posY: 'asc' }, { posX: 'asc' }, { label: 'asc' }],
      include: {
        zone: true,
        waiter: { select: { id: true, name: true } },
        orders: {
          where: { status: { notIn: ['CLOSED', 'CANCELLED'] } },
          select: {
            id: true,
            code: true,
            label: true,
            status: true,
            total: true,
            openedAt: true,
            guests: true,
            waiter: { select: { id: true, name: true } },
            items: { select: { id: true, status: true } },
          },
          orderBy: { openedAt: 'asc' },
        },
      },
    });

    const result = tables.map((table) => {
      const orders = table.orders.map((o) => ({
        ...o,
        total: toNumber(o.total),
        hasDraft: o.items.some((i) => i.status === 'DRAFT'),
        hasReady: o.items.some((i) => i.status === 'READY'),
        items: undefined,
      }));
      return {
        ...table,
        orders,
        openTotal: orders.reduce((acc, o) => acc + o.total, 0),
        openedAt: table.orders[0]?.openedAt ?? null,
      };
    });

    return { tables: result };
  });
}

export async function POST(req: Request) {
  return handler(async () => {
    const user = await requireUser('cms.tables');
    const data = await parseBody(req, tableSchema);
    const table = await prisma.table.create({ data });
    await prisma.auditLog.create({
      data: { userId: user.id, action: 'create', entity: 'Table', entityId: table.id },
    });
    emitTo([ROOMS.admin, ROOMS.pos], 'tables:changed', { reason: 'created' });
    return { table };
  });
}
