import { prisma } from '@/lib/db';
import { handler, notFound, parseBody, requireUser } from '@/lib/api';
import { menuProductUpdateSchema } from '@/lib/validators';
import { uniqueSlug } from '@/lib/slug';
import { emitTo, ROOMS } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('cms.menu');
    const data = await parseBody(req, menuProductUpdateSchema);

    const current = await prisma.menuProduct.findUnique({ where: { id } });
    if (!current) throw notFound('Producto no encontrado');

    const slug =
      data.slug || (data.name && data.name !== current.name)
        ? await uniqueSlug('menuProduct', data.slug || data.name || current.name, id)
        : undefined;

    const product = await prisma.menuProduct.update({
      where: { id },
      data: { ...data, ...(slug ? { slug } : {}) },
      include: { category: { select: { id: true, name: true, station: true } } },
    });

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'update', entity: 'MenuProduct', entityId: id },
    });
    emitTo([ROOMS.admin, ROOMS.pos], 'menu:changed', { reason: 'product-updated' });
    return { product };
  });
}

/**
 * Borrado seguro: si el producto ya se vendió, se desactiva en lugar de
 * eliminarse para no romper el histórico de cuentas.
 */
export async function DELETE(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('cms.menu');

    const sold = await prisma.orderItem.count({ where: { productId: id } });
    if (sold > 0) {
      await prisma.menuProduct.update({
        where: { id },
        data: { available: false, publicVisible: false },
      });
      await prisma.auditLog.create({
        data: { userId: user.id, action: 'archive', entity: 'MenuProduct', entityId: id },
      });
      emitTo([ROOMS.admin, ROOMS.pos], 'menu:changed', { reason: 'product-archived' });
      return {
        ok: true,
        archived: true,
        message: 'El producto tiene ventas asociadas: se archivó (oculto y no disponible).',
      };
    }

    await prisma.menuProduct.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: user.id, action: 'delete', entity: 'MenuProduct', entityId: id },
    });
    emitTo([ROOMS.admin, ROOMS.pos], 'menu:changed', { reason: 'product-deleted' });
    return { ok: true, archived: false };
  });
}
