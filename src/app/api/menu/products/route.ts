import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { handler, parseBody, parseQuery, requireUser } from '@/lib/api';
import { menuProductSchema } from '@/lib/validators';
import { uniqueSlug } from '@/lib/slug';
import { emitTo, ROOMS } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

const listQuery = z.object({
  categoryId: z.string().optional(),
  q: z.string().max(120).optional(),
  available: z.enum(['true', 'false']).optional(),
});

export async function GET(req: Request) {
  return handler(async () => {
    await requireUser('cms.menu');
    const q = parseQuery(req, listQuery);

    const where: Prisma.MenuProductWhereInput = {};
    if (q.categoryId) where.categoryId = q.categoryId;
    if (q.available) where.available = q.available === 'true';
    if (q.q) where.name = { contains: q.q, mode: 'insensitive' };

    const products = await prisma.menuProduct.findMany({
      where,
      orderBy: [{ category: { position: 'asc' } }, { position: 'asc' }, { name: 'asc' }],
      include: { category: { select: { id: true, name: true, station: true } } },
    });
    return { products };
  });
}

export async function POST(req: Request) {
  return handler(async () => {
    const user = await requireUser('cms.menu');
    const data = await parseBody(req, menuProductSchema);
    const slug = await uniqueSlug('menuProduct', data.slug || data.name);

    const last = await prisma.menuProduct.findFirst({
      where: { categoryId: data.categoryId },
      orderBy: { position: 'desc' },
    });

    const product = await prisma.menuProduct.create({
      data: { ...data, slug, position: data.position || (last ? last.position + 1 : 0) },
      include: { category: { select: { id: true, name: true, station: true } } },
    });

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'create', entity: 'MenuProduct', entityId: product.id },
    });
    emitTo([ROOMS.admin, ROOMS.pos], 'menu:changed', { reason: 'product-created' });
    return { product };
  });
}
