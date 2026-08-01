import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { galleryImageSchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    await requireUser('cms.gallery');
    const data = await parseBody(req, galleryImageSchema.partial());
    const image = await prisma.galleryImage.update({ where: { id }, data });
    return { image };
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    await requireUser('cms.gallery');
    await prisma.galleryImage.delete({ where: { id } });
    return { ok: true };
  });
}
