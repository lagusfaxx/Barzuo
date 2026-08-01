import { prisma } from '@/lib/db';
import { conflict, handler, notFound, parseBody, requireUser } from '@/lib/api';
import { menuCategoryUpdateSchema } from '@/lib/validators';
import { uniqueSlug } from '@/lib/slug';
import { emitTo, ROOMS } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('cms.menu');
    const data = await parseBody(req, menuCategoryUpdateSchema);

    const current = await prisma.menuCategory.findUnique({ where: { id } });
    if (!current) throw notFound('Categoría no encontrada');

    const slug =
      data.slug || (data.name && data.name !== current.name)
        ? await uniqueSlug('menuCategory', data.slug || data.name || current.name, id)
        : undefined;

    const category = await prisma.menuCategory.update({
      where: { id },
      data: { ...data, ...(slug ? { slug } : {}) },
    });

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'update', entity: 'MenuCategory', entityId: id },
    });
    emitTo([ROOMS.admin, ROOMS.pos], 'menu:changed', { reason: 'category-updated' });
    return { category };
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('cms.menu');

    const products = await prisma.menuProduct.count({ where: { categoryId: id } });
    if (products > 0) {
      throw conflict(
        `La categoría tiene ${products} producto(s). Movelos o eliminalos antes de borrarla.`,
      );
    }

    await prisma.menuCategory.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: user.id, action: 'delete', entity: 'MenuCategory', entityId: id },
    });
    emitTo([ROOMS.admin, ROOMS.pos], 'menu:changed', { reason: 'category-deleted' });
    return { ok: true };
  });
}
