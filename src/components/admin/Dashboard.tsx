'use client';

import Link from 'next/link';
import useSWR from 'swr';
import {
  Wallet,
  Receipt,
  Users,
  ChefHat,
  Wine,
  TrendingUp,
  CalendarDays,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { AdminPageHeader } from './AdminShell';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { ConnectionPill } from '@/components/app/AppShell';
import { fetcher } from '@/lib/client';
import { useRealtime, useTicker } from '@/hooks/useRealtime';
import { cn, elapsedLabel, formatDateShort, formatMoney, formatTime } from '@/lib/utils';

interface DashboardData {
  sales: {
    revenue: number;
    tips: number;
    discounts: number;
    closedOrders: number;
    ordersToday: number;
    averageTicket: number;
  };
  service: {
    openOrders: {
      id: string;
      code: string;
      status: string;
      total: number;
      openedAt: string;
      table: { label: string } | null;
      waiter: { name: string } | null;
    }[];
    openOrdersCount: number;
    openTotal: number;
    availableTables: number;
    occupiedTables: number;
    kitchenTickets: number;
    barTickets: number;
  };
  upcomingEvents: {
    id: string;
    title: string;
    slug: string;
    startsAt: string;
    imageUrl: string | null;
    artist: string | null;
  }[];
  topProducts: { name: string; quantity: number }[];
  recentClosed: {
    id: string;
    code: string;
    total: number;
    closedAt: string;
    paymentMethod: string | null;
    table: { label: string } | null;
  }[];
}

const PAYMENT_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  CARD: 'Tarjeta',
  TRANSFER: 'Transferencia',
  OTHER: 'Otro',
  MIXED: 'Mixto',
};

export function Dashboard() {
  const { data, error, isLoading, mutate } = useSWR<DashboardData>('/api/dashboard', fetcher, {
    refreshInterval: 30_000,
  });

  const connection = useRealtime(
    ['dashboard:changed', 'orders:changed', 'tickets:changed', 'tables:changed'],
    () => void mutate(),
  );
  useTicker(30_000);

  return (
    <>
      <AdminPageHeader
        title="Panel del servicio"
        description="Estado del salón en vivo y resultados de la jornada."
        actions={<ConnectionPill state={connection} />}
      />

      <div className="p-5 sm:p-8">
        {isLoading ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-28" />
              ))}
            </div>
            <Skeleton className="h-80" />
          </div>
        ) : error || !data ? (
          <ErrorState
            title="No pudimos cargar el panel"
            description="Revisá la conexión con la base de datos."
            onRetry={() => void mutate()}
          />
        ) : (
          <div className="space-y-8">
            {/* KPIs de la jornada */}
            <section aria-label="Resultados del día" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard
                label="Ventas de hoy"
                value={formatMoney(data.sales.revenue)}
                hint={`${data.sales.closedOrders} cuentas cerradas`}
                Icon={Wallet}
                highlight
              />
              <KpiCard
                label="Ticket promedio"
                value={formatMoney(data.sales.averageTicket)}
                hint={`${data.sales.ordersToday} cuentas abiertas hoy`}
                Icon={TrendingUp}
              />
              <KpiCard
                label="En sala ahora"
                value={formatMoney(data.service.openTotal)}
                hint={`${data.service.openOrdersCount} cuentas activas`}
                Icon={Receipt}
              />
              <KpiCard
                label="Mesas"
                value={`${data.service.occupiedTables} / ${
                  data.service.occupiedTables + data.service.availableTables
                }`}
                hint={`${data.service.availableTables} disponibles`}
                Icon={Users}
              />
            </section>

            {/* Estaciones */}
            <section aria-label="Cocina y barra" className="grid gap-4 sm:grid-cols-2">
              <StationCard
                title="Cocina"
                count={data.service.kitchenTickets}
                href="/kds/cocina"
                Icon={ChefHat}
              />
              <StationCard
                title="Barra"
                count={data.service.barTickets}
                href="/kds/barra"
                Icon={Wine}
              />
            </section>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              {/* Cuentas abiertas */}
              <section className="surface p-5 sm:p-6" aria-label="Cuentas abiertas">
                <header className="flex items-center justify-between">
                  <h2 className="font-display text-xl text-bone">Cuentas abiertas</h2>
                  <Link
                    href="/pos"
                    className="flex items-center gap-1.5 font-cond text-[11px] uppercase tracking-[0.14em] text-blood-400 hover:text-blood-300"
                  >
                    Ir al POS <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </header>

                {data.service.openOrders.length === 0 ? (
                  <EmptyState
                    className="mt-5 border-none py-10"
                    title="No hay cuentas abiertas"
                    description="Cuando el salón abra una mesa, va a aparecer acá."
                  />
                ) : (
                  <ul className="mt-5 divide-y divide-ink-line">
                    {data.service.openOrders.map((order) => (
                      <li key={order.id}>
                        <Link
                          href={`/pos/orden/${order.id}`}
                          className="flex items-center justify-between gap-4 py-3 transition-colors hover:text-bone"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-bone">
                              {order.table ? `Mesa ${order.table.label}` : `Cuenta #${order.code}`}
                            </p>
                            <p className="mt-0.5 flex items-center gap-2 text-[11px] text-bone-dim">
                              <Clock className="h-3 w-3" aria-hidden />
                              {elapsedLabel(order.openedAt)}
                              {order.waiter && <span>· {order.waiter.name}</span>}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <OrderStatus status={order.status} />
                            <span className="font-cond text-base text-bone">
                              {formatMoney(order.total)}
                            </span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Más vendidos */}
              <section className="surface p-5 sm:p-6" aria-label="Productos más vendidos">
                <h2 className="font-display text-xl text-bone">Más vendidos hoy</h2>
                {data.topProducts.length === 0 ? (
                  <p className="mt-5 text-sm text-bone-dim">Todavía no hay ventas registradas hoy.</p>
                ) : (
                  <ul className="mt-5 space-y-3">
                    {data.topProducts.map((product, i) => {
                      const max = data.topProducts[0].quantity || 1;
                      return (
                        <li key={product.name}>
                          <div className="flex items-baseline justify-between gap-3 text-sm">
                            <span className="truncate text-bone">
                              <span className="mr-2 font-cond text-bone-dim">{i + 1}</span>
                              {product.name}
                            </span>
                            <span className="shrink-0 font-cond text-bone-muted">
                              {product.quantity}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-ink-raised">
                            <div
                              className="h-full rounded-full bg-blood-600"
                              style={{ width: `${(product.quantity / max) * 100}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Próximos eventos */}
              <section className="surface p-5 sm:p-6" aria-label="Próximos eventos">
                <header className="flex items-center justify-between">
                  <h2 className="font-display text-xl text-bone">Próximos eventos</h2>
                  <Link
                    href="/admin/eventos"
                    className="flex items-center gap-1.5 font-cond text-[11px] uppercase tracking-[0.14em] text-blood-400 hover:text-blood-300"
                  >
                    Gestionar <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </header>

                {data.upcomingEvents.length === 0 ? (
                  <EmptyState
                    className="mt-5 border-none py-8"
                    title="Sin fechas publicadas"
                    description="Cargá el próximo show desde la sección Cartelera."
                    icon={<CalendarDays className="h-7 w-7" />}
                  />
                ) : (
                  <ul className="mt-5 space-y-3">
                    {data.upcomingEvents.map((event) => (
                      <li key={event.id} className="flex items-center gap-3">
                        <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-ink-raised">
                          {event.imageUrl && (
                            <img src={event.imageUrl} alt="" className="h-full w-full object-cover" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-bone">{event.title}</p>
                          <p className="text-[11px] text-bone-dim">
                            {formatDateShort(event.startsAt)} · {formatTime(event.startsAt)}
                            {event.artist ? ` · ${event.artist}` : ''}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Últimos cobros */}
              <section className="surface p-5 sm:p-6" aria-label="Últimos cobros">
                <h2 className="font-display text-xl text-bone">Últimos cobros</h2>
                {data.recentClosed.length === 0 ? (
                  <p className="mt-5 text-sm text-bone-dim">Todavía no se cerró ninguna cuenta hoy.</p>
                ) : (
                  <ul className="mt-5 divide-y divide-ink-line">
                    {data.recentClosed.map((order) => (
                      <li key={order.id} className="flex items-center justify-between gap-4 py-3">
                        <div>
                          <p className="text-sm text-bone">
                            {order.table ? `Mesa ${order.table.label}` : `#${order.code}`}
                          </p>
                          <p className="text-[11px] text-bone-dim">
                            {formatTime(order.closedAt)}
                            {order.paymentMethod
                              ? ` · ${PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}`
                              : ''}
                          </p>
                        </div>
                        <span className="font-cond text-base text-bone">
                          {formatMoney(order.total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function KpiCard({
  label,
  value,
  hint,
  Icon,
  highlight,
}: {
  label: string;
  value: string;
  hint?: string;
  Icon: typeof Wallet;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        'surface relative overflow-hidden p-5',
        highlight && 'border-blood-800/60 bg-blood-900/10',
      )}
    >
      <p className="flex items-center gap-2 font-cond text-[11px] uppercase tracking-[0.16em] text-bone-dim">
        <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
      </p>
      <p className="mt-2 font-display text-3xl text-bone">{value}</p>
      {hint && <p className="mt-1 text-xs text-bone-dim">{hint}</p>}
    </div>
  );
}

function StationCard({
  title,
  count,
  href,
  Icon,
}: {
  title: string;
  count: number;
  href: string;
  Icon: typeof ChefHat;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'surface flex items-center gap-4 p-5 transition-all hover:border-blood-700/70',
        count > 0 && 'border-blood-800/60',
      )}
    >
      <span
        className={cn(
          'flex h-12 w-12 items-center justify-center rounded-xl border',
          count > 0 ? 'border-blood-700 bg-blood-900/30 text-blood-300' : 'border-ink-line text-bone-dim',
        )}
      >
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="flex-1">
        <p className="font-cond text-[11px] uppercase tracking-[0.16em] text-bone-dim">
          Comandas en {title.toLowerCase()}
        </p>
        <p className="mt-0.5 font-display text-2xl text-bone">{count}</p>
      </div>
      <ArrowRight className="h-4 w-4 text-bone-dim" aria-hidden />
    </Link>
  );
}

function OrderStatus({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: 'amber' | 'blue' | 'green' | 'gold' }> = {
    OPEN: { label: 'Abierta', tone: 'amber' },
    IN_PROGRESS: { label: 'Preparando', tone: 'blue' },
    READY: { label: 'Listo', tone: 'green' },
    BILL_REQUESTED: { label: 'Pide cuenta', tone: 'gold' },
  };
  const meta = map[status];
  if (!meta) return null;
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}
