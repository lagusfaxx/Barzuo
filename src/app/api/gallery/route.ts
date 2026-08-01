import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { galleryImageSchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handler(async () => {
    const images = await prisma.galleryImage.findMany({
      where: { active: true },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
    });
    return { images };
  });
}

export async function POST(req: Request) {
  return handler(async () => {
    await requireUser('cms.gallery');
    const data = await parseBody(req, galleryImageSchema);
    const image = await prisma.galleryImage.create({ data });
    return { image };
  });
}
