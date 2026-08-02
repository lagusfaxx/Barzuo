'use client';

import Link from 'next/link';
import useSWR from 'swr';
import {
  CalendarDays,
  UtensilsCrossed,
  Images,
  Star,
  ArrowRight,
  Plus,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { AdminPageHeader } from './AdminShell';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui';
import { fetcher } from '@/lib/client';
import { formatDateShort, formatTime } from '@/lib/utils';

interface DashboardData {
  events: {
    published: number;
    drafts: number;
    upcoming: number;
    next: {
      id: string;
      title: string;
      slug: string;
      startsAt: string;
      imageUrl: string | null;
      artist: string | null;
      status: string;
      featured: boolean;
    }[];
    /** Publicados sin flyer cargado: lo que más se nota en la web */
    withoutImage: { id: string; title: string; slug: string }[];
  };
  menu: {
    categories: number;
    products: number;
    unavailable: number;
    featured: number;
  };
  gallery: { total: number };
}

export function Dashboard() {
  const { data, error, isLoading, mutate } = useSWR<DashboardData>('/api/dashboard', fetcher, {
    refreshInterval: 120_000,
  });

  return (
    <>
      <AdminPageHeader
        title="Panel"
        description="Estado de los contenidos que se publican en la web."
        actions={
          <Link href="/" target="_blank" className="btn-ghost text-xs">
            <ExternalLink className="h-3.5 w-3.5" /> Ver el sitio
          </Link>
        }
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
            <section aria-label="Resumen" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Shows por venir"
                value={data.events.upcoming}
                hint={`${data.events.published} publicados en total`}
                Icon={CalendarDays}
                href="/admin/eventos"
                highlight
              />
              <StatCard
                label="Borradores"
                value={data.events.drafts}
                hint={data.events.drafts > 0 ? 'Todavía no se ven en la web' : 'Nada pendiente'}
                Icon={Star}
                href="/admin/eventos"
              />
              <StatCard
                label="Productos en la carta"
                value={data.menu.products}
                hint={`${data.menu.categories} categorías · ${data.menu.unavailable} sin stock`}
                Icon={UtensilsCrossed}
                href="/admin/menu"
              />
              <StatCard
                label="Fotos en la galería"
                value={data.gallery.total}
                hint="Se muestran en la home"
                Icon={Images}
                href="/admin/galeria"
              />
            </section>

            {/* Aviso accionable: un show publicado sin flyer se ve pobre en la web */}
            {data.events.withoutImage.length > 0 && (
              <section className="rounded-2xl border border-amber-800/60 bg-amber-950/15 p-5">
                <h2 className="flex items-center gap-2 font-display text-lg text-bone">
                  <AlertTriangle className="h-4 w-4 text-amber-400" aria-hidden />
                  {data.events.withoutImage.length === 1
                    ? 'Hay un show publicado sin flyer'
                    : `Hay ${data.events.withoutImage.length} shows publicados sin flyer`}
                </h2>
                <p className="mt-1.5 text-sm text-bone-muted">
                  En la cartelera se ven con un fondo genérico. Subí el afiche para que queden bien.
                </p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {data.events.withoutImage.map((event) => (
                    <li key={event.id}>
                      <Link
                        href="/admin/eventos"
                        className="inline-flex items-center gap-1.5 rounded-full border border-amber-800/60 px-3 py-1.5 text-xs text-amber-200 transition-colors hover:bg-amber-950/40"
                      >
                        {event.title}
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <section className="surface p-5 sm:p-6" aria-label="Próximos shows">
                <header className="flex items-center justify-between">
                  <h2 className="font-display text-xl text-bone">Próximos shows</h2>
                  <Link
                    href="/admin/eventos"
                    className="flex items-center gap-1.5 font-cond text-[11px] uppercase tracking-[0.14em] text-blood-400 hover:text-blood-300"
                  >
                    Gestionar cartelera <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </header>

                {data.events.next.length === 0 ? (
                  <EmptyState
                    className="mt-5 border-none py-10"
                    title="No hay fechas cargadas"
                    description="Cargá el próximo show para que aparezca en la web."
                    icon={<CalendarDays className="h-7 w-7" />}
                    action={
                      <Link href="/admin/eventos" className="btn-primary mt-2 text-xs">
                        <Plus className="h-3.5 w-3.5" /> Nuevo evento
                      </Link>
                    }
                  />
                ) : (
                  <ul className="mt-5 divide-y divide-ink-line">
                    {data.events.next.map((event) => (
                      <li key={event.id} className="flex items-center gap-3 py-3">
                        <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-ink-raised">
                          {event.imageUrl ? (
                            <img src={event.imageUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-bone-dim">
                              ◆
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-2 text-sm text-bone">
                            {event.title}
                            {event.featured && <Badge tone="gold">Destacado</Badge>}
                            {event.status === 'SOLD_OUT' && <Badge tone="red">Agotado</Badge>}
                          </p>
                          <p className="mt-0.5 text-[11px] text-bone-dim">
                            {formatDateShort(event.startsAt)} · {formatTime(event.startsAt)}
                            {event.artist ? ` · ${event.artist}` : ''}
                          </p>
                        </div>
                        <Link
                          href={`/eventos/${event.slug}`}
                          target="_blank"
                          aria-label={`Ver ${event.title} en el sitio`}
                          className="shrink-0 rounded-lg p-2 text-bone-dim transition-colors hover:text-bone"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="surface p-5 sm:p-6" aria-label="Accesos rápidos">
                <h2 className="font-display text-xl text-bone">Cargar contenido</h2>
                <p className="mt-1 text-sm text-bone-muted">
                  Todo lo que subas acá se ve en la web al instante.
                </p>
                <ul className="mt-5 space-y-2">
                  {[
                    {
                      href: '/admin/eventos',
                      label: 'Nuevo show con su flyer',
                      Icon: CalendarDays,
                    },
                    { href: '/admin/menu', label: 'Agregar producto a la carta', Icon: UtensilsCrossed },
                    { href: '/admin/galeria', label: 'Subir fotos de la noche', Icon: Images },
                  ].map(({ href, label, Icon }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        className="flex items-center gap-3 rounded-xl border border-ink-line px-4 py-3.5 text-sm text-bone-muted transition-colors hover:border-blood-700/60 hover:bg-blood-900/10 hover:text-bone"
                      >
                        <Icon className="h-4 w-4 text-blood-400" aria-hidden />
                        {label}
                        <ArrowRight className="ml-auto h-3.5 w-3.5" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function StatCard({
  label,
  value,
  hint,
  Icon,
  href,
  highlight,
}: {
  label: string;
  value: number;
  hint?: string;
  Icon: typeof CalendarDays;
  href: string;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`surface block p-5 transition-colors hover:border-blood-700/60 ${
        highlight ? 'border-blood-800/60 bg-blood-900/10' : ''
      }`}
    >
      <p className="flex items-center gap-2 font-cond text-[11px] uppercase tracking-[0.16em] text-bone-dim">
        <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
      </p>
      <p className="mt-2 font-display text-3xl text-bone">{value}</p>
      {hint && <p className="mt-1 text-xs text-bone-dim">{hint}</p>}
    </Link>
  );
}
