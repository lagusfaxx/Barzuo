import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { handler, parseBody, parseQuery, requireUser } from '@/lib/api';
import { eventSchema } from '@/lib/validators';
import { uniqueSlug } from '@/lib/slug';
import { emitTo, ROOMS } from '@/lib/realtime';

export const dynamic = 'force-dynamic';

const listQuery = z.object({
  status: z.enum(['DRAFT', 'PUBLISHED', 'CANCELLED', 'SOLD_OUT', 'ALL']).optional(),
  featured: z.enum(['true', 'false']).optional(),
  upcoming: z.enum(['true', 'false']).optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  take: z.coerce.number().int().min(1).max(200).optional(),
  q: z.string().max(120).optional(),
});

/** Listado de eventos. Sin sesión sólo devuelve los publicados. */
export async function GET(req: Request) {
  return handler(async () => {
    const query = parseQuery(req, listQuery);
    const user = await getCurrentUser();
    const isStaff = user?.role === 'ADMIN' || user?.role === 'MANAGER';

    const where: Prisma.EventWhereInput = {};
    if (isStaff) {
      if (query.status && query.status !== 'ALL') where.status = query.status;
    } else {
      // El público sólo ve la cartelera publicada.
      where.status = 'PUBLISHED';
    }

    if (query.featured) where.featured = query.featured === 'true';
    if (query.upcoming === 'true') where.startsAt = { gte: new Date() };
    if (query.from || query.to) {
      where.startsAt = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: new Date(query.to) } : {}),
      };
    }
    if (query.q) {
      where.OR = [
        { title: { contains: query.q, mode: 'insensitive' } },
        { artist: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const events = await prisma.event.findMany({
      where,
      orderBy: { startsAt: query.upcoming === 'true' ? 'asc' : 'desc' },
      take: query.take ?? 60,
      include: { category: { select: { id: true, name: true, slug: true, color: true } } },
    });

    return { events };
  });
}

export async function POST(req: Request) {
  return handler(async () => {
    const user = await requireUser('cms.events');
    const data = await parseBody(req, eventSchema);
    const slug = await uniqueSlug('event', data.slug || data.title);

    const event = await prisma.event.create({
      data: { ...data, slug, coverPrice: data.coverPrice ?? null },
      include: { category: true },
    });

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'create', entity: 'Event', entityId: event.id },
    });
    emitTo([ROOMS.admin], 'events:changed', { reason: 'created' });

    return { event };
  });
}
