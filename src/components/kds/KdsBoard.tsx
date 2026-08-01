'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { AnimatePresence, motion } from 'framer-motion';
import { ChefHat, Wine, Flame, Check, Play, Volume2, VolumeX, AlertTriangle } from 'lucide-react';
import type { Role } from '@prisma/client';
import { AppHeader } from '@/components/app/AppShell';
import { Badge, Button, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { api, ApiClientError, fetcher } from '@/lib/client';
import { useRealtime, useTicker } from '@/hooks/useRealtime';
import { cn, elapsedLabel, elapsedMinutes, formatTime } from '@/lib/utils';

type Station = 'KITCHEN' | 'BAR';
type TicketStatus = 'NEW' | 'PREPARING' | 'READY' | 'DELIVERED' | 'CANCELLED';

interface Ticket {
  id: string;
  code: string;
  station: Station;
  status: TicketStatus;
  priority: boolean;
  createdAt: string;
  startedAt: string | null;
  readyAt: string | null;
  order: {
    id: string;
    code: string;
    notes: string | null;
    guests: number;
    label: string | null;
    table: { id: string; label: string } | null;
    waiter: { id: string; name: string } | null;
  };
  items: { id: string; nameSnapshot: string; quantity: number; note: string | null; status: string }[];
}

const COLUMNS: { status: TicketStatus; title: string; accent: string }[] = [
  { status: 'NEW', title: 'Nuevas', accent: 'text-blood-400' },
  { status: 'PREPARING', title: 'En preparación', accent: 'text-amber-400' },
  { status: 'READY', title: 'Listas', accent: 'text-emerald-400' },
];

/** Umbrales de demora para el semáforo de tiempo de cada comanda. */
const WARN_MINUTES = 12;
const LATE_MINUTES = 20;

export function KdsBoard({
  station,
  user,
}: {
  station: Station;
  user: { id: string; name: string; role: Role };
}) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [sound, setSound] = useState(true);
  const knownTickets = useRef<Set<string>>(new Set());

  const { data, error, isLoading, mutate } = useSWR<{ tickets: Ticket[] }>(
    `/api/tickets?station=${station}`,
    fetcher,
    { refreshInterval: 20_000 },
  );

  const connection = useRealtime(['tickets:changed'], (_event, payload) => {
    if (payload.station && payload.station !== station) return;
    void mutate();
  });

  useTicker(15_000);

  const tickets = useMemo(() => data?.tickets ?? [], [data]);

  // Aviso sonoro cuando entra una comanda nueva a esta estación.
  useEffect(() => {
    const incoming = tickets.filter((t) => t.status === 'NEW').map((t) => t.id);
    const isFirstLoad = knownTickets.current.size === 0;
    const fresh = incoming.filter((id) => !knownTickets.current.has(id));

    for (const id of incoming) knownTickets.current.add(id);
    for (const id of [...knownTickets.current]) {
      if (!tickets.some((t) => t.id === id)) knownTickets.current.delete(id);
    }

    if (!isFirstLoad && fresh.length > 0 && sound) playChime();
  }, [tickets, sound]);

  const grouped = useMemo(
    () =>
      COLUMNS.map((col) => ({
        ...col,
        tickets: tickets
          .filter((t) => t.status === col.status)
          .sort((a, b) => {
            if (a.priority !== b.priority) return a.priority ? -1 : 1;
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          }),
      })),
    [tickets],
  );

  async function advance(ticket: Ticket, status: TicketStatus) {
    setBusy(ticket.id);
    try {
      await api.patch(`/api/tickets/${ticket.id}`, { status });
      await mutate();
    } catch (err) {
      toast.error(
        'No se pudo actualizar la comanda',
        err instanceof ApiClientError ? err.message : undefined,
      );
    } finally {
      setBusy(null);
    }
  }

  async function togglePriority(ticket: Ticket) {
    setBusy(ticket.id);
    try {
      await api.patch(`/api/tickets/${ticket.id}`, { priority: !ticket.priority });
      await mutate();
    } catch {
      toast.error('No se pudo marcar la prioridad');
    } finally {
      setBusy(null);
    }
  }

  const StationIcon = station === 'KITCHEN' ? ChefHat : Wine;
  const stationName = station === 'KITCHEN' ? 'Cocina' : 'Barra';

  return (
    <>
      <AppHeader
        title={stationName}
        subtitle="Comandas"
        user={user}
        connection={connection}
        backHref={station === 'KITCHEN' ? '/kds/cocina' : '/kds/barra'}
        actions={
          <button
            type="button"
            onClick={() => setSound((s) => !s)}
            aria-label={sound ? 'Silenciar avisos' : 'Activar avisos sonoros'}
            title={sound ? 'Avisos sonoros activados' : 'Avisos sonoros silenciados'}
            className="touch-target rounded-full border border-ink-line p-2.5 text-bone-muted transition-colors hover:border-blood-600 hover:text-bone"
          >
            {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        }
      />

      <main className="p-4 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <StationIcon className="h-6 w-6 text-blood-500" aria-hidden />
          <h1 className="font-display text-2xl text-bone">Comandas de {stationName.toLowerCase()}</h1>
          <span className="ml-auto font-cond text-xs uppercase tracking-[0.16em] text-bone-dim">
            {tickets.length} activas
          </span>
        </div>

        {isLoading ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-72" />
            ))}
          </div>
        ) : error ? (
          <ErrorState
            title="No pudimos cargar las comandas"
            description="Revisá la conexión con el servidor."
            onRetry={() => void mutate()}
          />
        ) : tickets.length === 0 ? (
          <EmptyState
            title="Sin comandas pendientes"
            description={`Cuando el salón envíe un pedido a ${stationName.toLowerCase()}, va a aparecer acá al instante.`}
            icon={<StationIcon className="h-8 w-8" />}
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {grouped.map((column) => (
              <section key={column.status} aria-label={column.title} className="min-w-0">
                <header className="mb-3 flex items-center justify-between">
                  <h2
                    className={cn(
                      'font-cond text-xs uppercase tracking-[0.18em]',
                      column.accent,
                    )}
                  >
                    {column.title}
                  </h2>
                  <span className="font-cond text-xs text-bone-dim">{column.tickets.length}</span>
                </header>

                <ul className="space-y-3">
                  <AnimatePresence initial={false}>
                    {column.tickets.map((ticket) => (
                      <TicketCard
                        key={ticket.id}
                        ticket={ticket}
                        busy={busy === ticket.id}
                        onAdvance={advance}
                        onTogglePriority={togglePriority}
                      />
                    ))}
                  </AnimatePresence>

                  {column.tickets.length === 0 && (
                    <li className="rounded-xl border border-dashed border-ink-line px-4 py-8 text-center text-xs text-bone-dim">
                      Nada por acá
                    </li>
                  )}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>
    </>
  );
}

function TicketCard({
  ticket,
  busy,
  onAdvance,
  onTogglePriority,
}: {
  ticket: Ticket;
  busy: boolean;
  onAdvance: (ticket: Ticket, status: TicketStatus) => void;
  onTogglePriority: (ticket: Ticket) => void;
}) {
  const minutes = elapsedMinutes(ticket.createdAt);
  const late = minutes >= LATE_MINUTES;
  const warn = !late && minutes >= WARN_MINUTES;

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'overflow-hidden rounded-2xl border bg-ink-soft',
        ticket.priority
          ? 'border-blood-500 shadow-glow-sm'
          : late
            ? 'border-blood-700/80'
            : warn
              ? 'border-amber-800/70'
              : 'border-ink-line',
      )}
    >
      <header className="flex items-start justify-between gap-3 border-b border-ink-line px-4 py-3">
        <div>
          <p className="font-display text-2xl leading-none text-bone">
            {ticket.order.table ? `Mesa ${ticket.order.table.label}` : 'Mostrador'}
          </p>
          <p className="mt-1 font-cond text-[11px] uppercase tracking-[0.14em] text-bone-dim">
            {ticket.code} · pedido #{ticket.order.code}
            {ticket.order.waiter ? ` · ${ticket.order.waiter.name}` : ''}
          </p>
        </div>
        <div className="text-right">
          <p
            className={cn(
              'font-cond text-lg leading-none',
              late ? 'text-blood-300' : warn ? 'text-amber-300' : 'text-bone',
            )}
          >
            {elapsedLabel(ticket.createdAt)}
          </p>
          <p className="mt-1 text-[11px] text-bone-dim">{formatTime(ticket.createdAt)}</p>
        </div>
      </header>

      {(ticket.priority || late) && (
        <p
          className={cn(
            'flex items-center gap-1.5 px-4 py-2 font-cond text-[11px] uppercase tracking-[0.14em]',
            ticket.priority ? 'bg-blood-900/40 text-blood-200' : 'bg-blood-950/40 text-blood-300',
          )}
        >
          {ticket.priority ? <Flame className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
          {ticket.priority ? 'Urgente' : 'Demorada'}
        </p>
      )}

      <ul className="space-y-2.5 px-4 py-3">
        {ticket.items.map((item) => (
          <li key={item.id} className="flex gap-3">
            <span className="min-w-[2rem] font-display text-xl leading-none text-blood-400">
              {item.quantity}×
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-base leading-tight text-bone">{item.nameSnapshot}</p>
              {item.note && (
                <p className="mt-1 rounded-lg bg-amber-950/40 px-2 py-1 text-sm text-amber-200">
                  {item.note}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      {ticket.order.notes && (
        <p className="mx-4 mb-3 rounded-lg border border-ink-line px-3 py-2 text-xs text-bone-muted">
          Nota de la mesa: {ticket.order.notes}
        </p>
      )}

      <footer className="flex items-center gap-2 border-t border-ink-line px-4 py-3">
        <button
          type="button"
          onClick={() => onTogglePriority(ticket)}
          disabled={busy}
          aria-label={ticket.priority ? 'Quitar urgencia' : 'Marcar urgente'}
          className={cn(
            'touch-target rounded-lg border px-2.5 transition-colors',
            ticket.priority
              ? 'border-blood-600 text-blood-300'
              : 'border-ink-line text-bone-dim hover:text-bone',
          )}
        >
          <Flame className="h-4 w-4" />
        </button>

        {ticket.status === 'NEW' && (
          <Button
            className="flex-1"
            loading={busy}
            onClick={() => onAdvance(ticket, 'PREPARING')}
            icon={<Play className="h-4 w-4" />}
          >
            Empezar
          </Button>
        )}

        {ticket.status === 'PREPARING' && (
          <Button
            className="flex-1"
            variant="gold"
            loading={busy}
            onClick={() => onAdvance(ticket, 'READY')}
            icon={<Check className="h-4 w-4" />}
          >
            Marcar listo
          </Button>
        )}

        {ticket.status === 'READY' && (
          <>
            <Badge tone="green" className="flex-1 justify-center py-2">
              Esperando al camarero
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              loading={busy}
              onClick={() => onAdvance(ticket, 'PREPARING')}
            >
              Deshacer
            </Button>
          </>
        )}
      </footer>
    </motion.li>
  );
}

/** Campanilla sintetizada: sin archivos de audio ni descargas externas. */
function playChime() {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const now = ctx.currentTime;
    for (const [i, freq] of [880, 1320].entries()) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.32);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.34);
    }
    setTimeout(() => void ctx.close(), 1200);
  } catch {
    /* El aviso sonoro es un extra: si el navegador lo bloquea, se ignora. */
  }
}
