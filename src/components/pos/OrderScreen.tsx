'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import useSWR from 'swr';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Send,
  Trash2,
  Plus,
  Minus,
  Search,
  StickyNote,
  Receipt,
  Split,
  History,
  ChefHat,
  Wine,
  Check,
  RotateCcw,
  X,
} from 'lucide-react';
import type { Role } from '@prisma/client';
import { AppHeader } from '@/components/app/AppShell';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Field,
  Input,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { api, ApiClientError, fetcher } from '@/lib/client';
import { useRealtime, useTicker } from '@/hooks/useRealtime';
import { cn, elapsedLabel, formatMoney, formatTime, toNumber } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/* Tipos de la vista                                                          */
/* -------------------------------------------------------------------------- */

interface OrderItem {
  id: string;
  nameSnapshot: string;
  unitPrice: string | number;
  quantity: number;
  note: string | null;
  station: 'KITCHEN' | 'BAR';
  status: 'DRAFT' | 'SENT' | 'PREPARING' | 'READY' | 'DELIVERED' | 'CANCELLED';
  sentAt: string | null;
  productId: string | null;
}

interface OrderDetail {
  id: string;
  code: string;
  status: string;
  guests: number;
  label: string | null;
  notes: string | null;
  subtotal: string | number;
  discount: string | number;
  tip: string | number;
  total: string | number;
  openedAt: string;
  closedAt: string | null;
  paymentMethod: string | null;
  table: { id: string; label: string } | null;
  waiter: { id: string; name: string } | null;
  items: OrderItem[];
  tickets: { id: string; code: string; station: 'KITCHEN' | 'BAR'; status: string }[];
  events?: {
    id: string;
    type: string;
    message: string;
    createdAt: string;
    user: { name: string } | null;
  }[];
}

interface MenuCategory {
  id: string;
  name: string;
  icon: string | null;
  station: 'KITCHEN' | 'BAR';
  products: {
    id: string;
    name: string;
    price: string | number;
    available: boolean;
    station: 'KITCHEN' | 'BAR' | null;
    imageUrl: string | null;
  }[];
}

const ITEM_STATUS: Record<OrderItem['status'], { label: string; tone: 'neutral' | 'amber' | 'blue' | 'green' | 'red' }> = {
  DRAFT: { label: 'Sin enviar', tone: 'amber' },
  SENT: { label: 'En comanda', tone: 'blue' },
  PREPARING: { label: 'Preparando', tone: 'blue' },
  READY: { label: 'Listo', tone: 'green' },
  DELIVERED: { label: 'Entregado', tone: 'neutral' },
  CANCELLED: { label: 'Anulado', tone: 'red' },
};

/* -------------------------------------------------------------------------- */

export function OrderScreen({
  orderId,
  user,
  permissions,
}: {
  orderId: string;
  user: { id: string; name: string; role: Role };
  permissions: { close: boolean; discount: boolean; reopen: boolean; move: boolean };
}) {
  const router = useRouter();
  const toast = useToast();

  const { data, error, isLoading, mutate } = useSWR<{ order: OrderDetail }>(
    `/api/orders/${orderId}`,
    fetcher,
    { refreshInterval: 45_000 },
  );
  const { data: menuData } = useSWR<{ categories: MenuCategory[] }>('/api/menu?scope=pos', fetcher);

  const connection = useRealtime(['orders:changed', 'tickets:changed', 'menu:changed'], (_e, payload) => {
    if (!payload.orderId || payload.orderId === orderId) void mutate();
  });
  useTicker(30_000);

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [noteItem, setNoteItem] = useState<OrderItem | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<OrderItem | null>(null);
  const [showClose, setShowClose] = useState(false);
  const [showSplit, setShowSplit] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const order = data?.order;
  const categories = menuData?.categories ?? [];

  const draftItems = useMemo(
    () => order?.items.filter((i) => i.status === 'DRAFT') ?? [],
    [order],
  );
  const sentItems = useMemo(
    () => order?.items.filter((i) => i.status !== 'DRAFT' && i.status !== 'CANCELLED') ?? [],
    [order],
  );
  const cancelledItems = useMemo(
    () => order?.items.filter((i) => i.status === 'CANCELLED') ?? [],
    [order],
  );

  const draftTotal = draftItems.reduce((acc, i) => acc + toNumber(i.unitPrice) * i.quantity, 0);
  const isClosed = order?.status === 'CLOSED' || order?.status === 'CANCELLED';

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = activeCategory
      ? categories.filter((c) => c.id === activeCategory)
      : categories;
    return source
      .map((c) => ({
        ...c,
        products: c.products.filter((p) => (q ? p.name.toLowerCase().includes(q) : true)),
      }))
      .filter((c) => c.products.length > 0);
  }, [categories, activeCategory, query]);

  /* --- Acciones ---------------------------------------------------------- */

  async function run(key: string, fn: () => Promise<unknown>, successMessage?: string) {
    setBusy(key);
    try {
      await fn();
      await mutate();
      if (successMessage) toast.success(successMessage);
    } catch (err) {
      toast.error(
        'No se pudo completar la acción',
        err instanceof ApiClientError ? err.message : 'Error de conexión',
      );
    } finally {
      setBusy(null);
    }
  }

  const addProduct = (productId: string) =>
    run(`add-${productId}`, () =>
      api.post(`/api/orders/${orderId}/items`, { items: [{ productId, quantity: 1 }] }),
    );

  const changeQuantity = (item: OrderItem, delta: number) => {
    const next = item.quantity + delta;
    if (next < 1) {
      setConfirmDelete(item);
      return;
    }
    return run(`qty-${item.id}`, () =>
      api.patch(`/api/orders/${orderId}/items/${item.id}`, { quantity: next }),
    );
  };

  const removeItem = (item: OrderItem, reason?: string) =>
    run(
      `del-${item.id}`,
      () =>
        api.del(
          `/api/orders/${orderId}/items/${item.id}${reason ? `?reason=${encodeURIComponent(reason)}` : ''}`,
        ),
      item.status === 'DRAFT' ? 'Producto quitado' : 'Producto anulado',
    );

  const saveNote = () =>
    noteItem &&
    run(
      `note-${noteItem.id}`,
      () => api.patch(`/api/orders/${orderId}/items/${noteItem.id}`, { note: noteDraft }),
      'Nota guardada',
    ).then(() => setNoteItem(null));

  const sendOrder = () =>
    run(
      'send',
      async () => {
        const res = await api.post<{ tickets: { code: string; station: string }[] }>(
          `/api/orders/${orderId}/send`,
        );
        const destinos = res.tickets
          .map((t) => (t.station === 'KITCHEN' ? 'cocina' : 'barra'))
          .join(' y ');
        toast.success('Comanda enviada', `Salió a ${destinos}`);
      },
    );

  const requestBill = () =>
    run('bill', () => api.patch(`/api/orders/${orderId}`, { status: 'BILL_REQUESTED' }), 'Cuenta solicitada');

  const reopen = () =>
    run('reopen', () => api.post(`/api/orders/${orderId}/reopen`), 'Cuenta reabierta');

  const markDelivered = (ticketId: string) =>
    run(`deliver-${ticketId}`, () => api.patch(`/api/tickets/${ticketId}`, { status: 'DELIVERED' }), 'Entregado en mesa');

  /* --- Render ------------------------------------------------------------ */

  if (isLoading) {
    return (
      <>
        <AppHeader title="Cuenta" user={user} backHref="/pos" connection={connection} />
        <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_420px] lg:p-6">
          <Skeleton className="h-[70vh]" />
          <Skeleton className="h-[70vh]" />
        </div>
      </>
    );
  }

  if (error || !order) {
    return (
      <>
        <AppHeader title="Cuenta" user={user} backHref="/pos" connection={connection} />
        <div className="p-6">
          <ErrorState
            title="No pudimos cargar la cuenta"
            description="Puede haber sido cerrada o eliminada."
            onRetry={() => void mutate()}
          />
        </div>
      </>
    );
  }

  return (
    <>
      <AppHeader
        title={order.table ? `Mesa ${order.table.label}` : `Cuenta ${order.code}`}
        subtitle={order.label ?? `#${order.code}`}
        user={user}
        backHref="/pos"
        connection={connection}
        actions={
          <button
            type="button"
            onClick={() => router.push('/pos')}
            className="touch-target rounded-full border border-ink-line p-2.5 text-bone-muted transition-colors hover:border-blood-600 hover:text-bone"
            aria-label="Volver al salón"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />

      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_430px] lg:p-6">
        {/* ------------------------------------------------------------------ */}
        {/* Catálogo                                                            */}
        {/* ------------------------------------------------------------------ */}
        <section aria-label="Carta" className={cn(isClosed && 'pointer-events-none opacity-50')}>
          <div className="sticky top-[68px] z-20 -mx-1 bg-ink/95 px-1 pb-3 pt-1 backdrop-blur">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-bone-dim" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar producto…"
                aria-label="Buscar producto"
                className="field py-3 pl-10"
              />
            </div>

            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                className={cn(
                  'shrink-0 rounded-full border px-4 py-2 font-cond text-xs uppercase tracking-[0.14em] transition-all',
                  !activeCategory
                    ? 'border-blood-600 bg-blood-900/40 text-bone'
                    : 'border-ink-line text-bone-muted hover:text-bone',
                )}
              >
                Todo
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCategory(c.id)}
                  className={cn(
                    'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2',
                    'font-cond text-xs uppercase tracking-[0.14em] transition-all',
                    activeCategory === c.id
                      ? 'border-blood-600 bg-blood-900/40 text-bone'
                      : 'border-ink-line text-bone-muted hover:text-bone',
                  )}
                >
                  {c.icon && <span aria-hidden>{c.icon}</span>}
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <EmptyState
              className="mt-6"
              title="Sin productos"
              description={query ? 'Probá con otro término de búsqueda.' : 'La carta está vacía.'}
            />
          ) : (
            <div className="mt-2 space-y-6">
              {filteredProducts.map((category) => (
                <div key={category.id}>
                  <h2 className="flex items-center gap-2 font-cond text-xs uppercase tracking-[0.18em] text-bone-dim">
                    {category.icon && <span aria-hidden>{category.icon}</span>}
                    {category.name}
                    <span className="ml-1 inline-flex items-center gap-1 text-bone-dim">
                      {category.station === 'KITCHEN' ? (
                        <ChefHat className="h-3 w-3" aria-hidden />
                      ) : (
                        <Wine className="h-3 w-3" aria-hidden />
                      )}
                    </span>
                  </h2>
                  <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                    {category.products.map((product) => (
                      <li key={product.id}>
                        <button
                          type="button"
                          disabled={!product.available || busy === `add-${product.id}` || isClosed}
                          onClick={() => addProduct(product.id)}
                          className={cn(
                            'flex h-full w-full flex-col justify-between rounded-xl border border-ink-line bg-ink-soft p-3 text-left',
                            'transition-all duration-150 hover:border-blood-700 hover:bg-blood-900/10 active:scale-[0.97]',
                            'disabled:opacity-40 disabled:hover:border-ink-line disabled:hover:bg-ink-soft',
                            busy === `add-${product.id}` && 'border-blood-600',
                          )}
                        >
                          <span className="line-clamp-2 text-sm font-medium leading-tight text-bone">
                            {product.name}
                          </span>
                          <span className="mt-2 flex items-center justify-between gap-2">
                            <span className="font-cond text-sm text-blood-400">
                              {formatMoney(product.price)}
                            </span>
                            {!product.available && (
                              <span className="text-[10px] uppercase text-bone-dim">Sin stock</span>
                            )}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ------------------------------------------------------------------ */}
        {/* Cuenta                                                              */}
        {/* ------------------------------------------------------------------ */}
        <aside className="lg:sticky lg:top-[84px] lg:max-h-[calc(100dvh-100px)] lg:self-start">
          <div className="flex max-h-[calc(100dvh-100px)] flex-col rounded-2xl border border-ink-line bg-ink-soft">
            <header className="border-b border-ink-line p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-xl text-bone">
                    {order.table ? `Mesa ${order.table.label}` : 'Cuenta'}
                  </p>
                  <p className="mt-0.5 text-xs text-bone-dim">
                    #{order.code} · {order.guests} comensales · {elapsedLabel(order.openedAt)}
                  </p>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowHistory(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink-line px-3 py-1.5 font-cond text-[11px] uppercase tracking-[0.14em] text-bone-muted transition-colors hover:text-bone"
                >
                  <History className="h-3 w-3" /> Historial
                </button>
                {permissions.move && !isClosed && sentItems.length + draftItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowSplit(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ink-line px-3 py-1.5 font-cond text-[11px] uppercase tracking-[0.14em] text-bone-muted transition-colors hover:text-bone"
                  >
                    <Split className="h-3 w-3" /> Dividir / mover
                  </button>
                )}
              </div>
            </header>

            <div className="flex-1 overflow-y-auto p-4">
              {order.items.length === 0 ? (
                <EmptyState
                  title="Cuenta vacía"
                  description="Tocá productos de la carta para agregarlos al pedido."
                  className="border-none py-10"
                />
              ) : (
                <>
                  {draftItems.length > 0 && (
                    <section aria-label="Productos sin enviar">
                      <h3 className="flex items-center justify-between font-cond text-[11px] uppercase tracking-[0.16em] text-amber-400">
                        Borrador — sin enviar
                        <span>{formatMoney(draftTotal)}</span>
                      </h3>
                      <ul className="mt-3 space-y-2">
                        <AnimatePresence initial={false}>
                          {draftItems.map((item) => (
                            <motion.li
                              key={item.id}
                              layout
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.18 }}
                            >
                              <div className="rounded-xl border border-amber-900/50 bg-amber-950/10 p-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium text-bone">
                                      {item.nameSnapshot}
                                    </p>
                                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-bone-dim">
                                      {item.station === 'KITCHEN' ? (
                                        <ChefHat className="h-3 w-3" aria-hidden />
                                      ) : (
                                        <Wine className="h-3 w-3" aria-hidden />
                                      )}
                                      {formatMoney(item.unitPrice)} c/u
                                    </p>
                                    {item.note && (
                                      <p className="mt-1.5 rounded-lg bg-ink px-2 py-1 text-[11px] text-amber-200">
                                        {item.note}
                                      </p>
                                    )}
                                  </div>
                                  <span className="shrink-0 font-cond text-sm text-bone">
                                    {formatMoney(toNumber(item.unitPrice) * item.quantity)}
                                  </span>
                                </div>

                                <div className="mt-2.5 flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    aria-label="Quitar una unidad"
                                    onClick={() => changeQuantity(item, -1)}
                                    disabled={busy === `qty-${item.id}`}
                                    className="touch-target rounded-lg border border-ink-line px-2.5 text-bone-muted transition-colors hover:border-blood-600 hover:text-bone disabled:opacity-40"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="w-8 text-center font-cond text-base text-bone">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label="Agregar una unidad"
                                    onClick={() => changeQuantity(item, 1)}
                                    disabled={busy === `qty-${item.id}`}
                                    className="touch-target rounded-lg border border-ink-line px-2.5 text-bone-muted transition-colors hover:border-blood-600 hover:text-bone disabled:opacity-40"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNoteItem(item);
                                      setNoteDraft(item.note ?? '');
                                    }}
                                    className="ml-auto touch-target rounded-lg border border-ink-line px-2.5 text-bone-muted transition-colors hover:border-blood-600 hover:text-bone"
                                    aria-label="Agregar nota"
                                  >
                                    <StickyNote className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDelete(item)}
                                    className="touch-target rounded-lg border border-ink-line px-2.5 text-bone-muted transition-colors hover:border-blood-600 hover:text-blood-300"
                                    aria-label="Quitar producto"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </motion.li>
                          ))}
                        </AnimatePresence>
                      </ul>
                    </section>
                  )}

                  {sentItems.length > 0 && (
                    <section aria-label="Productos enviados" className={cn(draftItems.length > 0 && 'mt-6')}>
                      <h3 className="font-cond text-[11px] uppercase tracking-[0.16em] text-bone-dim">
                        Enviado a estaciones
                      </h3>
                      <ul className="mt-3 space-y-2">
                        {sentItems.map((item) => {
                          const meta = ITEM_STATUS[item.status];
                          return (
                            <li
                              key={item.id}
                              className="flex items-start justify-between gap-3 rounded-xl border border-ink-line p-3"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="text-sm text-bone">
                                  <span className="font-cond text-blood-400">{item.quantity}×</span>{' '}
                                  {item.nameSnapshot}
                                </p>
                                {item.note && (
                                  <p className="mt-1 text-[11px] text-bone-muted">{item.note}</p>
                                )}
                                <div className="mt-1.5 flex items-center gap-2">
                                  <Badge tone={meta.tone}>{meta.label}</Badge>
                                  {item.sentAt && (
                                    <span className="text-[11px] text-bone-dim">
                                      {elapsedLabel(item.sentAt)}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex shrink-0 flex-col items-end gap-1.5">
                                <span className="font-cond text-sm text-bone">
                                  {formatMoney(toNumber(item.unitPrice) * item.quantity)}
                                </span>
                                {!isClosed && (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDelete(item)}
                                    aria-label="Anular producto"
                                    className="rounded-lg p-1.5 text-bone-dim transition-colors hover:text-blood-300"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  )}

                  {/* Comandas listas para retirar */}
                  {order.tickets.filter((t) => t.status === 'READY').length > 0 && (
                    <section className="mt-6" aria-label="Comandas listas">
                      <h3 className="font-cond text-[11px] uppercase tracking-[0.16em] text-emerald-400">
                        Listo para retirar
                      </h3>
                      <ul className="mt-3 space-y-2">
                        {order.tickets
                          .filter((t) => t.status === 'READY')
                          .map((ticket) => (
                            <li
                              key={ticket.id}
                              className="flex items-center justify-between gap-3 rounded-xl border border-emerald-800/60 bg-emerald-950/20 p-3"
                            >
                              <span className="flex items-center gap-2 text-sm text-bone">
                                {ticket.station === 'KITCHEN' ? (
                                  <ChefHat className="h-4 w-4 text-emerald-400" />
                                ) : (
                                  <Wine className="h-4 w-4 text-emerald-400" />
                                )}
                                Comanda {ticket.code}
                              </span>
                              <Button
                                size="sm"
                                variant="ghost"
                                loading={busy === `deliver-${ticket.id}`}
                                onClick={() => markDelivered(ticket.id)}
                                icon={<Check className="h-3.5 w-3.5" />}
                              >
                                Entregado
                              </Button>
                            </li>
                          ))}
                      </ul>
                    </section>
                  )}

                  {cancelledItems.length > 0 && (
                    <section className="mt-6" aria-label="Anulados">
                      <h3 className="font-cond text-[11px] uppercase tracking-[0.16em] text-bone-dim">
                        Anulados
                      </h3>
                      <ul className="mt-2 space-y-1">
                        {cancelledItems.map((item) => (
                          <li key={item.id} className="text-xs text-bone-dim line-through">
                            {item.quantity}× {item.nameSnapshot}
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </>
              )}
            </div>

            {/* Totales y acciones */}
            <footer className="border-t border-ink-line p-4">
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between text-bone-muted">
                  <dt>Subtotal</dt>
                  <dd>{formatMoney(order.subtotal)}</dd>
                </div>
                {toNumber(order.discount) > 0 && (
                  <div className="flex justify-between text-bone-muted">
                    <dt>Descuento</dt>
                    <dd>−{formatMoney(order.discount)}</dd>
                  </div>
                )}
                {toNumber(order.tip) > 0 && (
                  <div className="flex justify-between text-bone-muted">
                    <dt>Propina</dt>
                    <dd>{formatMoney(order.tip)}</dd>
                  </div>
                )}
                <div className="flex items-baseline justify-between border-t border-ink-line pt-2">
                  <dt className="font-cond text-xs uppercase tracking-[0.16em] text-bone-muted">
                    Total
                  </dt>
                  <dd className="font-display text-2xl text-bone">{formatMoney(order.total)}</dd>
                </div>
              </dl>

              <div className="mt-4 space-y-2">
                {!isClosed && (
                  <>
                    <Button
                      className="w-full"
                      size="lg"
                      disabled={draftItems.length === 0}
                      loading={busy === 'send'}
                      onClick={sendOrder}
                      icon={<Send className="h-4 w-4" />}
                    >
                      {draftItems.length > 0
                        ? `Enviar comanda (${draftItems.length})`
                        : 'Nada para enviar'}
                    </Button>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="ghost"
                        onClick={requestBill}
                        loading={busy === 'bill'}
                        disabled={order.status === 'BILL_REQUESTED'}
                      >
                        Pedir cuenta
                      </Button>
                      <Button
                        variant="gold"
                        onClick={() => setShowClose(true)}
                        disabled={!permissions.close || draftItems.length > 0}
                        icon={<Receipt className="h-4 w-4" />}
                      >
                        Cobrar
                      </Button>
                    </div>
                    {draftItems.length > 0 && (
                      <p className="text-center text-[11px] text-amber-400">
                        Enviá o quitá el borrador antes de cobrar.
                      </p>
                    )}
                  </>
                )}

                {isClosed && (
                  <div className="space-y-2">
                    <p className="rounded-xl border border-ink-line bg-ink px-4 py-3 text-center text-sm text-bone-muted">
                      Cuenta {order.status === 'CANCELLED' ? 'anulada' : 'cerrada'}
                      {order.closedAt ? ` a las ${formatTime(order.closedAt)}` : ''}
                      {order.paymentMethod ? ` · ${PAYMENT_LABELS[order.paymentMethod] ?? ''}` : ''}
                    </p>
                    {permissions.reopen && order.status === 'CLOSED' && (
                      <Button
                        variant="ghost"
                        className="w-full"
                        onClick={reopen}
                        loading={busy === 'reopen'}
                        icon={<RotateCcw className="h-4 w-4" />}
                      >
                        Reabrir cuenta
                      </Button>
                    )}
                    <Button variant="quiet" className="w-full" onClick={() => router.push('/pos')}>
                      Volver al salón
                    </Button>
                  </div>
                )}
              </div>
            </footer>
          </div>
        </aside>
      </div>

      {/* --- Modales --------------------------------------------------------- */}

      <Modal
        open={Boolean(noteItem)}
        onClose={() => setNoteItem(null)}
        title="Nota para cocina/barra"
        description={noteItem?.nameSnapshot}
        size="sm"
        footer={
          <>
            <Button variant="quiet" onClick={() => setNoteItem(null)}>
              Cancelar
            </Button>
            <Button onClick={saveNote} loading={busy?.startsWith('note-')}>
              Guardar nota
            </Button>
          </>
        }
      >
        <Field label="Indicación" hint="Ej: sin cebolla, sin hielo, punto jugoso">
          <Textarea
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            maxLength={240}
            placeholder="Escribí la indicación…"
            autoFocus
          />
        </Field>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={confirmDelete?.status === 'DRAFT' ? 'Quitar producto' : 'Anular producto enviado'}
        message={
          confirmDelete?.status === 'DRAFT'
            ? `¿Quitar "${confirmDelete?.nameSnapshot}" del borrador?`
            : `"${confirmDelete?.nameSnapshot}" ya salió a la estación. Se anulará y quedará registrado en el historial de la cuenta.`
        }
        confirmLabel={confirmDelete?.status === 'DRAFT' ? 'Quitar' : 'Anular'}
        destructive
        loading={busy?.startsWith('del-')}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          void removeItem(confirmDelete).then(() => setConfirmDelete(null));
        }}
      />

      <CloseOrderModal
        open={showClose}
        order={order}
        canDiscount={permissions.discount}
        onClose={() => setShowClose(false)}
        onDone={() => {
          setShowClose(false);
          void mutate();
          toast.success('Cuenta cobrada y cerrada');
          router.push('/pos');
        }}
      />

      <SplitOrderModal
        open={showSplit}
        order={order}
        onClose={() => setShowSplit(false)}
        onDone={(targetId) => {
          setShowSplit(false);
          void mutate();
          toast.success('Productos movidos');
          if (targetId) router.push(`/pos/orden/${targetId}`);
        }}
      />

      <Modal
        open={showHistory}
        onClose={() => setShowHistory(false)}
        title="Historial de la cuenta"
        description="Cada cambio queda registrado con su responsable."
      >
        {order.events && order.events.length > 0 ? (
          <ol className="space-y-3">
            {order.events.map((event) => (
              <li key={event.id} className="flex gap-3 border-l border-ink-line pl-4">
                <div>
                  <p className="text-sm text-bone">{event.message}</p>
                  <p className="mt-0.5 text-[11px] text-bone-dim">
                    {formatTime(event.createdAt)}
                    {event.user ? ` · ${event.user.name}` : ''}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState title="Sin movimientos registrados" className="border-none" />
        )}
      </Modal>
    </>
  );
}

const PAYMENT_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  CARD: 'Tarjeta',
  TRANSFER: 'Transferencia',
  OTHER: 'Otro',
  MIXED: 'Mixto',
};

function OrderStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: 'neutral' | 'amber' | 'blue' | 'green' | 'gold' | 'red' }> = {
    OPEN: { label: 'Abierta', tone: 'amber' },
    IN_PROGRESS: { label: 'En preparación', tone: 'blue' },
    READY: { label: 'Listo', tone: 'green' },
    BILL_REQUESTED: { label: 'Pide cuenta', tone: 'gold' },
    CLOSED: { label: 'Cerrada', tone: 'neutral' },
    CANCELLED: { label: 'Anulada', tone: 'red' },
  };
  const meta = map[status] ?? map.OPEN;
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

/* -------------------------------------------------------------------------- */
/* Cobro                                                                      */
/* -------------------------------------------------------------------------- */

function CloseOrderModal({
  open,
  order,
  canDiscount,
  onClose,
  onDone,
}: {
  open: boolean;
  order: OrderDetail;
  canDiscount: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [method, setMethod] = useState('CASH');
  const [discount, setDiscount] = useState('0');
  const [tip, setTip] = useState('0');
  const [loading, setLoading] = useState(false);

  const subtotal = toNumber(order.subtotal);
  const total = Math.max(0, subtotal - (Number(discount) || 0)) + (Number(tip) || 0);

  async function submit() {
    setLoading(true);
    try {
      await api.post(`/api/orders/${order.id}/close`, {
        paymentMethod: method,
        discount: Number(discount) || 0,
        tip: Number(tip) || 0,
      });
      onDone();
    } catch (err) {
      toast.error(
        'No se pudo cerrar la cuenta',
        err instanceof ApiClientError ? err.message : undefined,
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Cobrar cuenta"
      description={order.table ? `Mesa ${order.table.label} · #${order.code}` : `#${order.code}`}
      size="sm"
      busy={loading}
      footer={
        <>
          <Button variant="quiet" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button variant="gold" onClick={submit} loading={loading}>
            Cobrar {formatMoney(total)}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Medio de pago" required>
          <Select value={method} onChange={(e) => setMethod(e.target.value)}>
            {Object.entries(PAYMENT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Descuento"
            hint={canDiscount ? undefined : 'Requiere permiso de encargado'}
          >
            <Input
              type="number"
              min={0}
              max={subtotal}
              value={discount}
              disabled={!canDiscount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </Field>
          <Field label="Propina">
            <Input type="number" min={0} value={tip} onChange={(e) => setTip(e.target.value)} />
          </Field>
        </div>

        <dl className="space-y-1.5 rounded-xl border border-ink-line bg-ink p-4 text-sm">
          <div className="flex justify-between text-bone-muted">
            <dt>Subtotal</dt>
            <dd>{formatMoney(subtotal)}</dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-ink-line pt-2">
            <dt className="font-cond text-xs uppercase tracking-[0.16em]">Total a cobrar</dt>
            <dd className="font-display text-2xl text-gold">{formatMoney(total)}</dd>
          </div>
        </dl>
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Dividir cuenta / mover productos                                           */
/* -------------------------------------------------------------------------- */

function SplitOrderModal({
  open,
  order,
  onClose,
  onDone,
}: {
  open: boolean;
  order: OrderDetail;
  onClose: () => void;
  onDone: (targetOrderId?: string) => void;
}) {
  const toast = useToast();
  const [selected, setSelected] = useState<string[]>([]);
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [targetTable, setTargetTable] = useState('');
  const [targetOrder, setTargetOrder] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [loading, setLoading] = useState(false);

  const { data } = useSWR<{ tables: { id: string; label: string; orders: { id: string; code: string; label: string | null }[] }[] }>(
    open ? '/api/tables' : null,
    fetcher,
  );

  const movable = order.items.filter((i) => i.status !== 'CANCELLED');
  const openOrders =
    data?.tables.flatMap((t) =>
      t.orders
        .filter((o) => o.id !== order.id)
        .map((o) => ({ id: o.id, label: `Mesa ${t.label} · ${o.label ?? `#${o.code}`}` })),
    ) ?? [];

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  async function submit() {
    if (selected.length === 0) {
      toast.error('Elegí al menos un producto');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post<{ order: { id: string } }>('/api/orders/move-items', {
        itemIds: selected,
        ...(mode === 'existing'
          ? { targetOrderId: targetOrder }
          : { targetTableId: targetTable || order.table?.id, targetLabel: newLabel || undefined }),
      });
      setSelected([]);
      onDone(res.order.id);
    } catch (err) {
      toast.error(
        'No se pudieron mover los productos',
        err instanceof ApiClientError ? err.message : undefined,
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Dividir cuenta o mover productos"
      description="Seleccioná los productos y elegí el destino."
      busy={loading}
      footer={
        <>
          <Button variant="quiet" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={loading} disabled={selected.length === 0}>
            Mover {selected.length > 0 ? `(${selected.length})` : ''}
          </Button>
        </>
      }
    >
      <ul className="space-y-2">
        {movable.map((item) => (
          <li key={item.id}>
            <label
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors',
                selected.includes(item.id)
                  ? 'border-blood-600 bg-blood-900/20'
                  : 'border-ink-line hover:border-blood-800',
              )}
            >
              <input
                type="checkbox"
                checked={selected.includes(item.id)}
                onChange={() => toggle(item.id)}
                className="h-4 w-4 accent-blood-600"
              />
              <span className="flex-1 text-sm text-bone">
                <span className="font-cond text-blood-400">{item.quantity}×</span>{' '}
                {item.nameSnapshot}
              </span>
              <span className="font-cond text-sm text-bone-muted">
                {formatMoney(toNumber(item.unitPrice) * item.quantity)}
              </span>
            </label>
          </li>
        ))}
      </ul>

      <div className="mt-6 space-y-4 border-t border-ink-line pt-5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('new')}
            className={cn(
              'flex-1 rounded-xl border px-4 py-2.5 font-cond text-xs uppercase tracking-[0.14em] transition-colors',
              mode === 'new' ? 'border-blood-600 bg-blood-900/30 text-bone' : 'border-ink-line text-bone-muted',
            )}
          >
            Cuenta nueva
          </button>
          <button
            type="button"
            onClick={() => setMode('existing')}
            disabled={openOrders.length === 0}
            className={cn(
              'flex-1 rounded-xl border px-4 py-2.5 font-cond text-xs uppercase tracking-[0.14em] transition-colors disabled:opacity-40',
              mode === 'existing' ? 'border-blood-600 bg-blood-900/30 text-bone' : 'border-ink-line text-bone-muted',
            )}
          >
            Cuenta existente
          </button>
        </div>

        {mode === 'new' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Mesa destino">
              <Select value={targetTable} onChange={(e) => setTargetTable(e.target.value)}>
                <option value="">Misma mesa</option>
                {data?.tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    Mesa {t.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Nombre de la cuenta">
              <Input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Cuenta 2"
                maxLength={60}
              />
            </Field>
          </div>
        ) : (
          <Field label="Cuenta destino" required>
            <Select value={targetOrder} onChange={(e) => setTargetOrder(e.target.value)}>
              <option value="">Elegí una cuenta…</option>
              {openOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>
    </Modal>
  );
}
