import { prisma } from '@/lib/db';
import { handler, requireUser } from '@/lib/api';

export const dynamic = 'force-dynamic';

/** Estado de los contenidos publicados, para el panel. */
export async function GET() {
  return handler(async () => {
    await requireUser('admin.dashboard');

    const now = new Date();

    const [
      published,
      drafts,
      upcoming,
      next,
      withoutImage,
      categories,
      products,
      unavailable,
      featured,
      gallery,
    ] = await Promise.all([
      prisma.event.count({ where: { status: 'PUBLISHED' } }),
      prisma.event.count({ where: { status: 'DRAFT' } }),
      prisma.event.count({
        where: { status: { in: ['PUBLISHED', 'SOLD_OUT'] }, startsAt: { gte: now } },
      }),
      prisma.event.findMany({
        where: { status: { in: ['PUBLISHED', 'SOLD_OUT'] }, startsAt: { gte: now } },
        orderBy: { startsAt: 'asc' },
        take: 6,
        select: {
          id: true,
          title: true,
          slug: true,
          startsAt: true,
          imageUrl: true,
          artist: true,
          status: true,
          featured: true,
        },
      }),
      prisma.event.findMany({
        where: {
          status: { in: ['PUBLISHED', 'SOLD_OUT'] },
          startsAt: { gte: now },
          OR: [{ imageUrl: null }, { imageUrl: '' }],
        },
        orderBy: { startsAt: 'asc' },
        take: 8,
        select: { id: true, title: true, slug: true },
      }),
      prisma.menuCategory.count({ where: { active: true } }),
      prisma.menuProduct.count(),
      prisma.menuProduct.count({ where: { available: false } }),
      prisma.menuProduct.count({ where: { featured: true } }),
      prisma.galleryImage.count({ where: { active: true } }),
    ]);

    return {
      events: { published, drafts, upcoming, next, withoutImage },
      menu: { categories, products, unavailable, featured },
      gallery: { total: gallery },
    };
  });
}
