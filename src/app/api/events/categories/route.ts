import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { eventCategorySchema } from '@/lib/validators';
import { uniqueSlug } from '@/lib/slug';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handler(async () => {
    const categories = await prisma.eventCategory.findMany({
      where: { active: true },
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
    });
    return { categories };
  });
}

export async function POST(req: Request) {
  return handler(async () => {
    await requireUser('cms.events');
    const data = await parseBody(req, eventCategorySchema);
    const slug = await uniqueSlug('eventCategory', data.slug || data.name);
    const category = await prisma.eventCategory.create({ data: { ...data, slug } });
    return { category };
  });
}
