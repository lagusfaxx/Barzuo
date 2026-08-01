import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { menuCategorySchema } from '@/lib/validators';
import { uniqueSlug } from '@/lib/slug';
import { emitTo, ROOMS } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handler(async () => {
    await requireUser('cms.menu');
    const categories = await prisma.menuCategory.findMany({
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { products: true } } },
    });
    return { categories };
  });
}

export async function POST(req: Request) {
  return handler(async () => {
    const user = await requireUser('cms.menu');
    const data = await parseBody(req, menuCategorySchema);
    const slug = await uniqueSlug('menuCategory', data.slug || data.name);

    const last = await prisma.menuCategory.findFirst({ orderBy: { position: 'desc' } });
    const category = await prisma.menuCategory.create({
      data: { ...data, slug, position: data.position || (last ? last.position + 1 : 0) },
    });

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'create', entity: 'MenuCategory', entityId: category.id },
    });
    emitTo([ROOMS.admin, ROOMS.pos], 'menu:changed', { reason: 'category-created' });
    return { category };
  });
}
