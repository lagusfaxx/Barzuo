import type { Prisma } from '@prisma/client';

/** Datos que necesita una pantalla de comandas para pintar un ticket. */
export const TICKET_INCLUDE = {
  order: {
    select: {
      id: true,
      code: true,
      notes: true,
      guests: true,
      label: true,
      table: { select: { id: true, label: true } },
      waiter: { select: { id: true, name: true } },
    },
  },
  items: {
    where: { status: { not: 'CANCELLED' as const } },
    orderBy: { createdAt: 'asc' as const },
    select: { id: true, nameSnapshot: true, quantity: true, note: true, status: true },
  },
} satisfies Prisma.TicketInclude;

export type TicketWithDetails = Prisma.TicketGetPayload<{ include: typeof TICKET_INCLUDE }>;
