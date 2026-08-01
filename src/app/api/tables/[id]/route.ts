import { prisma } from '@/lib/db';
import { conflict, handler, requireUser, parseBody } from '@/lib/api';
import { tableUpdateSchema } from '@/lib/validators';
import { emitTo, ROOMS } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('cms.tables');
    const data = await parseBody(req, tableUpdateSchema);

    if (data.active === false) {
      const open = await prisma.order.count({
        where: { tableId: id, status: { notIn: ['CLOSED', 'CANCELLED'] } },
      });
      if (open > 0) throw conflict('No se puede desactivar una mesa con cuentas abiertas');
    }

    const table = await prisma.table.update({ where: { id }, data });
    await prisma.auditLog.create({
      data: { userId: user.id, action: 'update', entity: 'Table', entityId: id },
    });
    emitTo([ROOMS.admin, ROOMS.pos], 'tables:changed', { reason: 'updated', tableId: id });
    return { table };
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('cms.tables');

    const orders = await prisma.order.count({ where: { tableId: id } });
    if (orders > 0) {
      throw conflict(
        'La mesa tiene historial de cuentas. Desactivala en lugar de eliminarla para conservar los datos.',
      );
    }

    await prisma.table.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: user.id, action: 'delete', entity: 'Table', entityId: id },
    });
    emitTo([ROOMS.admin, ROOMS.pos], 'tables:changed', { reason: 'deleted' });
    return { ok: true };
  });
}
