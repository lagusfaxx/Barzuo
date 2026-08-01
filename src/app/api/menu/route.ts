import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { handler, parseQuery } from '@/lib/api';

export const dynamic = 'force-dynamic';

const query = z.object({
  /** "public" = carta del sitio, "pos" = todo lo vendible por el camarero */
  scope: z.enum(['public', 'pos', 'all']).default('public'),
});

/** Carta completa agrupada por categoría; alimenta la web pública y el POS. */
export async function GET(req: Request) {
  return handler(async () => {
    const { scope } = parseQuery(req, query);
    const user = await getCurrentUser();
    const effectiveScope = scope === 'public' || !user ? 'public' : scope;

    const categoryWhere: Prisma.MenuCategoryWhereInput =
      effectiveScope === 'all' ? {} : { active: true };

    const productWhere: Prisma.MenuProductWhereInput =
      effectiveScope === 'public'
        ? { publicVisible: true }
        : effectiveScope === 'pos'
          ? {}
          : {};

    const categories = await prisma.menuCategory.findMany({
      where: categoryWhere,
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
      include: {
        products: {
          where: productWhere,
          orderBy: [{ position: 'asc' }, { name: 'asc' }],
        },
      },
    });

    // La web pública no muestra categorías vacías.
    const result =
      effectiveScope === 'public' ? categories.filter((c) => c.products.length > 0) : categories;

    return { categories: result };
  });
}
