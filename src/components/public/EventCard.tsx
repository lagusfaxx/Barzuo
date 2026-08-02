import Link from 'next/link';
import { CalendarDays, Clock, Ticket, Music2 } from 'lucide-react';
import { Badge } from '@/components/ui';
import { cn, formatDateLong, formatMoney, formatTime } from '@/lib/utils';

export interface EventCardData {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  artist?: string | null;
  imageUrl?: string | null;
  startsAt: Date | string;
  /** Decimal de Prisma, número o string: se normaliza al renderizar */
  coverPrice?: number | string | { toString(): string } | null;
  featured?: boolean;
  status?: string;
  category?: { name: string; color: string } | null;
}

/** Fondo de respaldo cuando un evento todavía no tiene afiche cargado. */
function PosterFallback({ title }: { title: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-ink-raised via-ink-soft to-blood-900/40">
      <span className="px-6 text-center font-display text-2xl text-bone/40">{title}</span>
    </div>
  );
}

export function EventCard({
  event,
  priority,
  className,
  tilt,
}: {
  event: EventCardData;
  priority?: boolean;
  className?: string;
  /** Inclinación leve, para que la cartelera no se lea como una grilla perfecta */
  tilt?: 'left' | 'right';
}) {
  const date = new Date(event.startsAt);
  const isSoldOut = event.status === 'SOLD_OUT';
  const isCancelled = event.status === 'CANCELLED';
  const cover = event.coverPrice != null ? Number(event.coverPrice) : null;

  return (
    <article
      className={cn(
        'group relative overflow-hidden rounded-2xl border border-ink-line bg-ink-soft',
        'transition-all duration-500 hover:-translate-y-1 hover:rotate-0 hover:border-blood-700/70 hover:shadow-card',
        tilt === 'left' && '-rotate-[0.6deg]',
        tilt === 'right' && 'rotate-[0.6deg]',
        className,
      )}
    >
      <Link href={`/eventos/${event.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden">
          {event.imageUrl ? (
            // Afiches en SVG o bitmap servidos desde el volumen o desde /public.
            <img
              src={event.imageUrl}
              alt={`Afiche de ${event.title}`}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
            />
          ) : (
            <PosterFallback title={event.title} />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/25 to-transparent opacity-90" />

          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            {event.featured && <Badge tone="gold">Destacado</Badge>}
            {isSoldOut && <Badge tone="red">Agotado</Badge>}
            {isCancelled && <Badge tone="neutral">Cancelado</Badge>}
          </div>

          {event.category && (
            <span
              className="absolute right-4 top-4 rounded-full px-2.5 py-1 font-cond text-[11px] uppercase tracking-[0.14em] text-bone"
              style={{ backgroundColor: `${event.category.color}dd` }}
            >
              {event.category.name}
            </span>
          )}

          <div className="absolute inset-x-0 bottom-0 p-5">
            <p className="eyebrow mb-2 flex items-center gap-1.5 text-bone-muted">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden />
              {formatDateLong(date)}
            </p>
            <h3 className="font-display text-2xl leading-tight text-bone">{event.title}</h3>
            {(event.subtitle || event.artist) && (
              <p className="mt-1.5 line-clamp-1 text-sm text-bone-muted">
                {event.subtitle ?? event.artist}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-ink-line px-5 py-3.5">
          <div className="flex items-center gap-4 text-xs text-bone-muted">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-blood-400" aria-hidden />
              {formatTime(date)}
            </span>
            {event.artist && (
              <span className="hidden items-center gap-1.5 sm:flex">
                <Music2 className="h-3.5 w-3.5 text-blood-400" aria-hidden />
                <span className="line-clamp-1 max-w-[10rem]">{event.artist}</span>
              </span>
            )}
          </div>
          <span className="flex items-center gap-1.5 font-cond text-xs uppercase tracking-[0.14em] text-bone">
            <Ticket className="h-3.5 w-3.5 text-blood-400" aria-hidden />
            {cover === null ? 'Consultar' : cover === 0 ? 'Entrada libre' : formatMoney(cover)}
          </span>
        </div>
      </Link>
    </article>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-line bg-ink-soft">
      <div className="skeleton aspect-[3/4] rounded-none" />
      <div className="space-y-2 px-5 py-4">
        <div className="skeleton h-3 w-1/3" />
        <div className="skeleton h-3 w-2/3" />
      </div>
    </div>
  );
}
