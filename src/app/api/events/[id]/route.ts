import { prisma } from '@/lib/db';
import { handler, notFound, parseBody, requireUser } from '@/lib/api';
import { eventUpdateSchema } from '@/lib/validators';
import { uniqueSlug } from '@/lib/slug';
import { emitTo, ROOMS } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    await requireUser('cms.events');
    const event = await prisma.event.findUnique({ where: { id }, include: { category: true } });
    if (!event) throw notFound('Evento no encontrado');
    return { event };
  });
}

export async function PATCH(req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('cms.events');
    const data = await parseBody(req, eventUpdateSchema);

    const current = await prisma.event.findUnique({ where: { id } });
    if (!current) throw notFound('Evento no encontrado');

    const slug =
      data.slug || (data.title && data.title !== current.title)
        ? await uniqueSlug('event', data.slug || data.title || current.title, id)
        : undefined;

    const event = await prisma.event.update({
      where: { id },
      data: { ...data, ...(slug ? { slug } : {}) },
      include: { category: true },
    });

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'update', entity: 'Event', entityId: id },
    });
    emitTo([ROOMS.admin], 'events:changed', { reason: 'updated' });

    return { event };
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const user = await requireUser('cms.events');
    await prisma.event.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: user.id, action: 'delete', entity: 'Event', entityId: id },
    });
    emitTo([ROOMS.admin], 'events:changed', { reason: 'deleted' });
    return { ok: true };
  });
}
