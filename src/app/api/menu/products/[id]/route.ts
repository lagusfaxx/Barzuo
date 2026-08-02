import { prisma } from '@/lib/db';
import { handler, notFound, parseBody, requireUser } from '@/lib/api';
import { menuProductUpdateSchema } from '@/lib/validators';
import { uniqueSlug } from '@/lib/slug';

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
      include: { category: { select: { id: true, name: true } } },
    });

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'update', entity: 'MenuProduct', entityId: id },
    });
    return { product };
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('cms.menu');

    await prisma.menuProduct.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: user.id, action: 'delete', entity: 'MenuProduct', entityId: id },
    });
    return { ok: true, archived: false };
  });
}
