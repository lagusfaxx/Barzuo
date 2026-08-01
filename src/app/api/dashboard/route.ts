import { prisma } from '@/lib/db';
import { handler, requireUser } from '@/lib/api';
import { toNumber } from '@/lib/utils';

export const dynamic = 'force-dynamic';

/** Métricas en vivo del servicio para el panel administrativo. */
export async function GET() {
  return handler(async () => {
    await requireUser('admin.dashboard');

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [
      salesToday,
      ordersTodayCount,
      openOrders,
      tables,
      kitchenTickets,
      barTickets,
      upcomingEvents,
      topProductsRaw,
      recentClosed,
    ] = await Promise.all([
      prisma.order.aggregate({
        _sum: { total: true, tip: true, discount: true },
        _count: true,
        where: { status: 'CLOSED', closedAt: { gte: startOfDay } },
      }),
      prisma.order.count({ where: { createdAt: { gte: startOfDay } } }),
      prisma.order.findMany({
        where: { status: { notIn: ['CLOSED', 'CANCELLED'] } },
        select: {
          id: true,
          code: true,
          status: true,
          total: true,
          openedAt: true,
          table: { select: { label: true } },
          waiter: { select: { name: true } },
        },
        orderBy: { openedAt: 'asc' },
      }),
      prisma.table.groupBy({ by: ['status'], _count: true, where: { active: true } }),
      prisma.ticket.count({ where: { station: 'KITCHEN', status: { in: ['NEW', 'PREPARING'] } } }),
      prisma.ticket.count({ where: { station: 'BAR', status: { in: ['NEW', 'PREPARING'] } } }),
      prisma.event.findMany({
        where: { status: 'PUBLISHED', startsAt: { gte: new Date() } },
        orderBy: { startsAt: 'asc' },
        take: 5,
        select: { id: true, title: true, startsAt: true, imageUrl: true, artist: true, slug: true },
      }),
      prisma.orderItem.groupBy({
        by: ['nameSnapshot'],
        _sum: { quantity: true },
        where: { status: { not: 'CANCELLED' }, createdAt: { gte: startOfDay } },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 6,
      }),
      prisma.order.findMany({
        where: { status: 'CLOSED', closedAt: { gte: startOfDay } },
        select: {
          id: true,
          code: true,
          total: true,
          closedAt: true,
          paymentMethod: true,
          table: { select: { label: true } },
        },
        orderBy: { closedAt: 'desc' },
        take: 8,
      }),
    ]);

    const tablesByStatus = Object.fromEntries(tables.map((t) => [t.status, t._count]));
    const availableTables = tablesByStatus.AVAILABLE ?? 0;
    const occupiedTables = (tablesByStatus.OCCUPIED ?? 0) + (tablesByStatus.BILL_REQUESTED ?? 0);

    const closedCount = salesToday._count || 0;
    const revenue = toNumber(salesToday._sum.total);

    return {
      sales: {
        revenue,
        tips: toNumber(salesToday._sum.tip),
        discounts: toNumber(salesToday._sum.discount),
        closedOrders: closedCount,
        ordersToday: ordersTodayCount,
        averageTicket: closedCount ? Math.round(revenue / closedCount) : 0,
      },
      service: {
        openOrders: openOrders.map((o) => ({ ...o, total: toNumber(o.total) })),
        openOrdersCount: openOrders.length,
        openTotal: openOrders.reduce((acc, o) => acc + toNumber(o.total), 0),
        availableTables,
        occupiedTables,
        kitchenTickets,
        barTickets,
      },
      upcomingEvents,
      topProducts: topProductsRaw.map((p) => ({
        name: p.nameSnapshot,
        quantity: p._sum.quantity ?? 0,
      })),
      recentClosed: recentClosed.map((o) => ({ ...o, total: toNumber(o.total) })),
    };
  });
}
