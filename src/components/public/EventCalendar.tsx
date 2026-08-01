'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, CalendarDays, Clock, ArrowRight } from 'lucide-react';
import { cn, dateKey, formatDateLong, formatTime, MONTHS_ES, WEEKDAYS_ES_SHORT } from '@/lib/utils';
import { Badge } from '@/components/ui';

export interface CalendarEvent {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  artist?: string | null;
  imageUrl?: string | null;
  startsAt: string;
  status: string;
  featured: boolean;
  category?: { name: string; color: string } | null;
}

/**
 * Calendario mensual de la cartelera: navegación entre meses, marcadores por
 * día y detalle de la fecha seleccionada. Todo en cliente sobre los eventos ya
 * cargados desde la base de datos.
 */
export function EventCalendar({ events }: { events: CalendarEvent[] }) {
  const today = new Date();
  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState<string | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const key = dateKey(event.startsAt);
      const list = map.get(key) ?? [];
      list.push(event);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const grid = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Semana que empieza en lunes (convención local)
    const leading = (first.getDay() + 6) % 7;

    const cells: { date: Date | null; key: string }[] = [];
    for (let i = 0; i < leading; i++) cells.push({ date: null, key: `pad-${i}` });
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      cells.push({ date, key: dateKey(date) });
    }
    while (cells.length % 7 !== 0) cells.push({ date: null, key: `tail-${cells.length}` });
    return cells;
  }, [cursor]);

  const move = (delta: number) => {
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + delta, 1));
    setSelected(null);
  };

  const todayKey = dateKey(today);
  const selectedEvents = selected ? (byDay.get(selected) ?? []) : [];

  const monthEventCount = grid.reduce(
    (acc, cell) => acc + (cell.date ? (byDay.get(cell.key)?.length ?? 0) : 0),
    0,
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="surface p-5 sm:p-7">
        <header className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl text-bone">
              {MONTHS_ES[cursor.getMonth()]}{' '}
              <span className="text-bone-dim">{cursor.getFullYear()}</span>
            </h3>
            <p className="mt-1 text-xs text-bone-muted">
              {monthEventCount === 0
                ? 'Sin fechas este mes'
                : `${monthEventCount} ${monthEventCount === 1 ? 'evento' : 'eventos'} en cartelera`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Mes anterior"
              className="touch-target rounded-full border border-ink-line p-2.5 text-bone-muted transition-all hover:border-blood-600 hover:text-bone"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
                setSelected(null);
              }}
              className="rounded-full border border-ink-line px-4 font-cond text-xs uppercase tracking-[0.16em] text-bone-muted transition-all hover:border-blood-600 hover:text-bone"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Mes siguiente"
              className="touch-target rounded-full border border-ink-line p-2.5 text-bone-muted transition-all hover:border-blood-600 hover:text-bone"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="mt-7 grid grid-cols-7 gap-1 sm:gap-2">
          {WEEKDAYS_ES_SHORT.map((d) => (
            <div
              key={d}
              className="pb-2 text-center font-cond text-[11px] uppercase tracking-[0.16em] text-bone-dim"
            >
              {d}
            </div>
          ))}

          {grid.map((cell) => {
            if (!cell.date) return <div key={cell.key} />;

            const dayEvents = byDay.get(cell.key) ?? [];
            const hasEvents = dayEvents.length > 0;
            const isToday = cell.key === todayKey;
            const isSelected = cell.key === selected;
            const isPast = cell.date < new Date(todayKey);

            return (
              <button
                key={cell.key}
                type="button"
                disabled={!hasEvents}
                onClick={() => setSelected(isSelected ? null : cell.key)}
                aria-label={`${cell.date.getDate()} de ${MONTHS_ES[cursor.getMonth()]}${
                  hasEvents ? `, ${dayEvents.length} evento(s)` : ', sin eventos'
                }`}
                aria-pressed={isSelected}
                className={cn(
                  'relative flex aspect-square flex-col items-center justify-center rounded-lg border text-sm transition-all duration-200',
                  isSelected
                    ? 'border-blood-500 bg-blood-900/40 text-bone'
                    : hasEvents
                      ? 'border-ink-line bg-ink-raised text-bone hover:border-blood-600 hover:bg-blood-900/20'
                      : 'border-transparent text-bone-dim',
                  isToday && !isSelected && 'border-gold/50',
                  isPast && !hasEvents && 'opacity-40',
                  hasEvents && 'cursor-pointer',
                )}
              >
                <span className={cn('font-cond', isToday && 'text-gold')}>
                  {cell.date.getDate()}
                </span>
                {hasEvents && (
                  <span className="absolute bottom-1.5 flex gap-0.5">
                    {dayEvents.slice(0, 3).map((e) => (
                      <span
                        key={e.id}
                        className="h-1 w-1 rounded-full"
                        style={{ backgroundColor: e.category?.color ?? '#b31226' }}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-6 text-xs text-bone-dim">
          Tocá un día marcado para ver los shows de esa fecha.
        </p>
      </div>

      {/* Panel lateral: detalle del día o próximos shows */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <AnimatePresence mode="wait">
          <motion.div
            key={selected ?? 'proximos'}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="surface p-5 sm:p-7"
          >
            <p className="eyebrow flex items-center gap-2">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden />
              {selected ? formatDateLong(selected) : 'Próximos shows'}
            </p>

            <ul className="mt-6 space-y-4">
              {(selected
                ? selectedEvents
                : events
                    .filter((e) => new Date(e.startsAt) >= new Date())
                    .slice(0, 5)
              ).map((event) => (
                <li key={event.id}>
                  <Link
                    href={`/eventos/${event.slug}`}
                    className="group flex gap-4 rounded-xl border border-ink-line p-3 transition-all hover:border-blood-700/70 hover:bg-blood-900/10"
                  >
                    <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-ink-raised">
                      {event.imageUrl ? (
                        <img
                          src={event.imageUrl}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-bone-dim">
                          ◆
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-bone-dim">
                        <Clock className="h-3 w-3" aria-hidden />
                        {formatTime(event.startsAt)}
                      </p>
                      <h4 className="mt-1 font-display text-base leading-tight text-bone group-hover:text-blood-300">
                        {event.title}
                      </h4>
                      {event.subtitle && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-bone-muted">
                          {event.subtitle}
                        </p>
                      )}
                      {event.status === 'SOLD_OUT' && (
                        <Badge tone="red" className="mt-1.5">
                          Agotado
                        </Badge>
                      )}
                    </div>
                  </Link>
                </li>
              ))}

              {selected && selectedEvents.length === 0 && (
                <li className="rounded-xl border border-dashed border-ink-line px-4 py-8 text-center text-sm text-bone-muted">
                  No hay shows este día.
                </li>
              )}
            </ul>

            {!selected && (
              <Link
                href="#todos"
                className="mt-6 flex items-center gap-2 font-cond text-xs uppercase tracking-[0.16em] text-blood-400 transition-colors hover:text-blood-300"
              >
                Ver todos los eventos <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
