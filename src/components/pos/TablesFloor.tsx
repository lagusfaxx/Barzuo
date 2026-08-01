'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import useSWR from 'swr';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Users,
  Clock,
  Plus,
  ChefHat,
  Wine,
  ReceiptText,
  CircleDot,
  LayoutGrid,
} from 'lucide-react';
import type { Role } from '@prisma/client';
import { AppHeader } from '@/components/app/AppShell';
import { Badge, Button, EmptyState, ErrorState, Field, Input, Select, Skeleton } from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { api, ApiClientError, fetcher } from '@/lib/client';
import { useRealtime, useTicker } from '@/hooks/useRealtime';
import { cn, elapsedLabel, formatMoney } from '@/lib/utils';

interface TableOrder {
  id: string;
  code: string;
  label: string | null;
  status: string;
  total: number;
  openedAt: string;
  guests: number;
  hasDraft: boolean;
  hasReady: boolean;
  waiter: { id: string; name: string } | null;
}

interface TableView {
  id: string;
  label: string;
  capacity: number;
  status: string;
  active: boolean;
  posX: number;
  posY: number;
  zone: { id: string; name: string } | null;
  waiter: { id: string; name: string } | null;
  orders: TableOrder[];
  openTotal: number;
  openedAt: string | null;
}

const STATUS_STYLES: Record<string, { label: string; ring: string; dot: string }> = {
  AVAILABLE: { label: 'Disponible', ring: 'border-ink-line hover:border-emerald-700/70', dot: 'bg-emerald-500' },
  OCCUPIED: { label: 'Ocupada', ring: 'border-blood-800/70', dot: 'bg-blood-500' },
  BILL_REQUESTED: { label: 'Pide cuenta', ring: 'border-gold/60', dot: 'bg-gold' },
  RESERVED: { label: 'Reservada', ring: 'border-sky-800/70', dot: 'bg-sky-400' },
  DISABLED: { label: 'Inactiva', ring: 'border-ink-line opacity-50', dot: 'bg-bone-dim' },
};

/** Estado operativo derivado de las cuentas abiertas de la mesa. */
function tableSignal(table: TableView) {
  if (table.orders.some((o) => o.hasReady)) return { label: 'Listo para servir', tone: 'green' as const };
  if (table.orders.some((o) => o.hasDraft)) return { label: 'Pedido sin enviar', tone: 'amber' as const };
  if (table.orders.some((o) => o.status === 'IN_PROGRESS'))
    return { label: 'En preparación', tone: 'blue' as const };
  if (table.orders.some((o) => o.status === 'BILL_REQUESTED'))
    return { label: 'Pide cuenta', tone: 'gold' as const };
  return null;
}

export function TablesFloor({
  user,
  canManageTables,
}: {
  user: { id: string; name: string; role: Role };
  canManageTables: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [zone, setZone] = useState<string>('all');
  const [openTable, setOpenTable] = useState<TableView | null>(null);
  const [guests, setGuests] = useState('2');
  const [label, setLabel] = useState('');
  const [creating, setCreating] = useState(false);

  const { data, error, isLoading, mutate } = useSWR<{ tables: TableView[] }>(
    '/api/tables',
    fetcher,
    { refreshInterval: 60_000, revalidateOnFocus: true },
  );

  const connection = useRealtime(['tables:changed', 'orders:changed', 'tickets:changed'], () => {
    void mutate();
  });

  useTicker(30_000);

  const tables = useMemo(() => data?.tables.filter((t) => t.active) ?? [], [data]);
  const zones = useMemo(() => {
    const set = new Map<string, string>();
    for (const t of tables) if (t.zone) set.set(t.zone.id, t.zone.name);
    return [...set.entries()];
  }, [tables]);

  const visible = zone === 'all' ? tables : tables.filter((t) => t.zone?.id === zone);

  const stats = useMemo(() => {
    const occupied = tables.filter((t) => t.orders.length > 0);
    return {
      free: tables.length - occupied.length,
      occupied: occupied.length,
      pending: tables.filter((t) => t.orders.some((o) => o.hasDraft)).length,
      ready: tables.filter((t) => t.orders.some((o) => o.hasReady)).length,
      total: occupied.reduce((acc, t) => acc + t.openTotal, 0),
    };
  }, [tables]);

  async function openOrder() {
    if (!openTable) return;
    setCreating(true);
    try {
      const { order } = await api.post<{ order: { id: string } }>('/api/orders', {
        tableId: openTable.id,
        guests: Number(guests) || 1,
        label: label.trim() || undefined,
      });
      toast.success(`Cuenta abierta en ${openTable.label}`);
      setOpenTable(null);
      setLabel('');
      setGuests('2');
      router.push(`/pos/orden/${order.id}`);
    } catch (err) {
      toast.error(
        'No se pudo abrir la cuenta',
        err instanceof ApiClientError ? err.message : undefined,
      );
    } finally {
      setCreating(false);
    }
  }

  function onTableClick(table: TableView) {
    if (table.orders.length === 1) {
      router.push(`/pos/orden/${table.orders[0].id}`);
      return;
    }
    setOpenTable(table);
  }

  return (
    <>
      <AppHeader
        title="Salón"
        subtitle="Punto de venta"
        user={user}
        connection={connection}
        backHref="/pos"
        navLinks={[
          { href: '/pos', label: 'Mesas', active: true },
          ...(canManageTables ? [{ href: '/admin/mesas', label: 'Configurar salón' }] : []),
        ]}
      />

      <main className="px-4 py-5 sm:px-6 sm:py-7">
        {/* Resumen del servicio */}
        <section
          aria-label="Resumen del servicio"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
        >
          {[
            { label: 'Mesas libres', value: stats.free, Icon: LayoutGrid, tone: 'text-emerald-400' },
            { label: 'Ocupadas', value: stats.occupied, Icon: Users, tone: 'text-blood-400' },
            { label: 'Sin enviar', value: stats.pending, Icon: ReceiptText, tone: 'text-amber-400' },
            { label: 'Listo para servir', value: stats.ready, Icon: CircleDot, tone: 'text-emerald-400' },
            {
              label: 'En sala',
              value: formatMoney(stats.total),
              Icon: Wine,
              tone: 'text-bone',
              wide: true,
            },
          ].map(({ label: l, value, Icon, tone }) => (
            <div key={l} className="surface-raised p-4">
              <p className="flex items-center gap-1.5 font-cond text-[11px] uppercase tracking-[0.14em] text-bone-dim">
                <Icon className="h-3.5 w-3.5" aria-hidden /> {l}
              </p>
              <p className={cn('mt-1.5 font-display text-2xl', tone)}>{value}</p>
            </div>
          ))}
        </section>

        {/* Filtro por zona */}
        {zones.length > 1 && (
          <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
            {[['all', 'Todo el salón'] as [string, string], ...zones].map(([id, name]) => (
              <button
                key={id}
                type="button"
                onClick={() => setZone(id)}
                className={cn(
                  'whitespace-nowrap rounded-full border px-4 py-2 font-cond text-xs uppercase tracking-[0.14em] transition-all',
                  zone === id
                    ? 'border-blood-600 bg-blood-900/40 text-bone'
                    : 'border-ink-line text-bone-muted hover:border-blood-700 hover:text-bone',
                )}
              >
                {name}
              </button>
            ))}
          </div>
        )}

        {/* Plano de mesas */}
        <section className="mt-6">
          {isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-40" />
              ))}
            </div>
          ) : error ? (
            <ErrorState
              title="No pudimos cargar el salón"
              description="Revisá la conexión con el servidor e intentá de nuevo."
              onRetry={() => void mutate()}
            />
          ) : visible.length === 0 ? (
            <EmptyState
              title="No hay mesas configuradas"
              description={
                canManageTables
                  ? 'Creá las mesas del salón desde la configuración para empezar a tomar pedidos.'
                  : 'Pedile al encargado que configure las mesas del salón.'
              }
              action={
                canManageTables ? (
                  <Link href="/admin/mesas" className="btn-ghost mt-2">
                    Configurar salón
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              <AnimatePresence initial={false}>
                {visible.map((table) => {
                  const style = STATUS_STYLES[table.status] ?? STATUS_STYLES.AVAILABLE;
                  const signal = tableSignal(table);
                  const isFree = table.orders.length === 0;

                  return (
                    <motion.li
                      key={table.id}
                      layout
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.2 }}
                    >
                      <button
                        type="button"
                        onClick={() => onTableClick(table)}
                        className={cn(
                          'flex h-full w-full flex-col rounded-2xl border bg-ink-soft p-4 text-left',
                          'transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]',
                          style.ring,
                          !isFree && 'bg-ink-raised',
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-display text-3xl leading-none text-bone">
                            {table.label}
                          </span>
                          <span
                            className={cn('mt-1.5 h-2.5 w-2.5 rounded-full', style.dot)}
                            aria-hidden
                          />
                        </div>

                        <p className="mt-1 flex items-center gap-1 font-cond text-[11px] uppercase tracking-[0.14em] text-bone-dim">
                          <Users className="h-3 w-3" aria-hidden />
                          {table.capacity} {table.zone ? `· ${table.zone.name}` : ''}
                        </p>

                        <div className="mt-auto pt-4">
                          {isFree ? (
                            <span className="flex items-center gap-1.5 font-cond text-xs uppercase tracking-[0.14em] text-emerald-400">
                              <Plus className="h-3.5 w-3.5" /> Abrir cuenta
                            </span>
                          ) : (
                            <>
                              {signal && (
                                <Badge tone={signal.tone} className="mb-2">
                                  {signal.label}
                                </Badge>
                              )}
                              <p className="font-display text-xl text-bone">
                                {formatMoney(table.openTotal)}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-bone-dim">
                                {table.openedAt && (
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" aria-hidden />
                                    {elapsedLabel(table.openedAt)}
                                  </span>
                                )}
                                {table.orders[0]?.waiter && <span>{table.orders[0].waiter.name}</span>}
                                {table.orders.length > 1 && (
                                  <span className="text-gold">{table.orders.length} cuentas</span>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </section>

        <p className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-bone-dim">
          {Object.entries(STATUS_STYLES)
            .filter(([key]) => key !== 'DISABLED')
            .map(([key, s]) => (
              <span key={key} className="flex items-center gap-1.5">
                <span className={cn('h-2 w-2 rounded-full', s.dot)} aria-hidden /> {s.label}
              </span>
            ))}
        </p>
      </main>

      {/* Mesa con varias cuentas o mesa libre */}
      <Modal
        open={Boolean(openTable)}
        onClose={() => setOpenTable(null)}
        title={openTable ? `Mesa ${openTable.label}` : ''}
        description={
          openTable?.orders.length
            ? 'Elegí una cuenta abierta o abrí una nueva.'
            : 'Abrí una cuenta para empezar a cargar el pedido.'
        }
        busy={creating}
        footer={
          <>
            <Button variant="quiet" onClick={() => setOpenTable(null)} disabled={creating}>
              Cancelar
            </Button>
            <Button onClick={openOrder} loading={creating} icon={<Plus className="h-4 w-4" />}>
              Abrir cuenta nueva
            </Button>
          </>
        }
      >
        {openTable && openTable.orders.length > 0 && (
          <ul className="mb-6 space-y-2">
            {openTable.orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/pos/orden/${order.id}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-ink-line p-4 transition-colors hover:border-blood-700 hover:bg-blood-900/10"
                >
                  <div>
                    <p className="font-medium text-bone">
                      {order.label ?? `Cuenta #${order.code}`}
                    </p>
                    <p className="mt-0.5 text-xs text-bone-dim">
                      {order.guests} comensales · abierta hace {elapsedLabel(order.openedAt)}
                      {order.waiter ? ` · ${order.waiter.name}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-lg text-bone">{formatMoney(order.total)}</p>
                    {order.hasDraft && <Badge tone="amber">Sin enviar</Badge>}
                    {!order.hasDraft && order.hasReady && <Badge tone="green">Listo</Badge>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Comensales">
            <Select value={guests} onChange={(e) => setGuests(e.target.value)}>
              {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'persona' : 'personas'}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Nombre de la cuenta" hint="Opcional: útil si la mesa se divide">
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ej: Cuenta 2"
              maxLength={60}
            />
          </Field>
        </div>

        <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-bone-dim">
          <ChefHat className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          Al enviar la comanda, los productos se separan automáticamente entre cocina y barra.
        </p>
      </Modal>
    </>
  );
}
