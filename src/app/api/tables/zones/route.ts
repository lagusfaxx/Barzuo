import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { zoneSchema } from '@/lib/validators';
import { emitTo, ROOMS } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handler(async () => {
    await requireUser();
    const zones = await prisma.zone.findMany({ orderBy: { position: 'asc' } });
    return { zones };
  });
}

export async function POST(req: Request) {
  return handler(async () => {
    await requireUser('cms.tables');
    const data = await parseBody(req, zoneSchema);
    const zone = await prisma.zone.create({ data });
    emitTo([ROOMS.admin, ROOMS.pos], 'tables:changed', { reason: 'zone-created' });
    return { zone };
  });
}
