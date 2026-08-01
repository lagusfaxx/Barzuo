import { z } from 'zod';
import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { emitTo, ROOMS } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

const schema = z.object({
  type: z.enum(['category', 'product']),
  ids: z.array(z.string().min(1)).min(1, 'Nada para reordenar'),
});

/** Persiste el nuevo orden de categorías o productos (drag & drop del CMS). */
export async function POST(req: Request) {
  return handler(async () => {
    await requireUser('cms.menu');
    const { type, ids } = await parseBody(req, schema);

    await prisma.$transaction(
      ids.map((id, index) =>
        type === 'category'
          ? prisma.menuCategory.update({ where: { id }, data: { position: index } })
          : prisma.menuProduct.update({ where: { id }, data: { position: index } }),
      ),
    );

    emitTo([ROOMS.admin, ROOMS.pos], 'menu:changed', { reason: 'reordered' });
    return { ok: true, count: ids.length };
  });
}
