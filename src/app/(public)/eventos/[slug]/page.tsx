import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  CalendarDays,
  Clock,
  DoorOpen,
  Ticket,
  Music2,
  MapPin,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { prisma } from '@/lib/db';
import { getSiteSettings, directionsLink } from '@/lib/site';
import { EventCard } from '@/components/public/EventCard';
import { Reveal } from '@/components/motion/Reveal';
import { Badge } from '@/components/ui';
import { formatDateLong, formatMoney, formatTime } from '@/lib/utils';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

async function getEvent(slug: string) {
  return prisma.event.findFirst({
    where: { slug, status: { in: ['PUBLISHED', 'SOLD_OUT', 'CANCELLED'] } },
    include: { category: true },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) return { title: 'Evento no encontrado' };

  const description =
    event.description?.slice(0, 180) ??
    `${event.title} en BARZUO Restobar — ${formatDateLong(event.startsAt)}.`;

  return {
    title: event.title,
    description,
    openGraph: {
      title: `${event.title} · BARZUO`,
      description,
      type: 'article',
      images: event.imageUrl ? [{ url: event.imageUrl }] : undefined,
    },
  };
}

export default async function EventDetailPage({ params }: Props) {
  const { slug } = await params;
  const [event, settings] = await Promise.all([getEvent(slug), getSiteSettings()]);
  if (!event) notFound();

  const related = await prisma.event.findMany({
    where: {
      id: { not: event.id },
      status: 'PUBLISHED',
      startsAt: { gte: new Date() },
    },
    orderBy: { startsAt: 'asc' },
    take: 3,
    include: { category: { select: { name: true, color: true } } },
  });

  const cover = event.coverPrice != null ? Number(event.coverPrice) : null;
  const isPast = event.startsAt < new Date();

  const facts = [
    { Icon: CalendarDays, label: 'Fecha', value: formatDateLong(event.startsAt) },
    { Icon: Clock, label: 'Comienza', value: `${formatTime(event.startsAt)} h` },
    ...(event.doorsAt
      ? [{ Icon: DoorOpen, label: 'Puertas', value: `${formatTime(event.doorsAt)} h` }]
      : []),
    {
      Icon: Ticket,
      label: 'Entrada',
      value: cover === null ? 'Consultar' : cover === 0 ? 'Libre' : formatMoney(cover),
    },
    ...(event.artist ? [{ Icon: Music2, label: 'En escena', value: event.artist }] : []),
  ];

  return (
    <>
      <article>
        {/* Cabecera con afiche a sangre */}
        <header className="relative min-h-[76svh] overflow-hidden pt-32">
          <div className="absolute inset-0">
            {event.imageUrl ? (
              <img
                src={event.imageUrl}
                alt=""
                aria-hidden
                className="h-full w-full object-cover opacity-45"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-ink-raised to-blood-900/40" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/85 to-ink/60" />
            <div aria-hidden className="absolute inset-0 bg-grain opacity-[0.06] mix-blend-overlay" />
          </div>

          <div className="container-x relative grid items-center gap-12 pb-20 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
            <Reveal className="order-2 lg:order-1">
              <Link
                href="/eventos"
                className="inline-flex items-center gap-2 font-cond text-xs uppercase tracking-[0.2em] text-bone-muted transition-colors hover:text-bone"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Volver a la cartelera
              </Link>

              <div className="mt-6 flex flex-wrap items-center gap-2">
                {event.category && (
                  <span
                    className="rounded-full px-3 py-1 font-cond text-[11px] uppercase tracking-[0.16em] text-bone"
                    style={{ backgroundColor: `${event.category.color}dd` }}
                  >
                    {event.category.name}
                  </span>
                )}
                {event.featured && <Badge tone="gold">Destacado</Badge>}
                {event.status === 'SOLD_OUT' && <Badge tone="red">Agotado</Badge>}
                {event.status === 'CANCELLED' && <Badge tone="neutral">Cancelado</Badge>}
                {isPast && event.status !== 'CANCELLED' && <Badge tone="neutral">Ya pasó</Badge>}
              </div>

              <h1 className="display-lg mt-5 text-balance">{event.title}</h1>
              {event.subtitle && (
                <p className="mt-4 font-display text-xl text-blood-400">{event.subtitle}</p>
              )}

              <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {facts.map(({ Icon, label, value }) => (
                  <div key={label} className="rounded-xl border border-ink-line bg-ink/60 p-4">
                    <p className="flex items-center gap-1.5 font-cond text-[11px] uppercase tracking-[0.14em] text-bone-dim">
                      <Icon className="h-3.5 w-3.5 text-blood-500" aria-hidden />
                      {label}
                    </p>
                    <p className="mt-1.5 text-sm font-medium capitalize text-bone">{value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                {event.ticketUrl && event.status !== 'CANCELLED' && !isPast && (
                  <a
                    href={event.ticketUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="btn-primary"
                  >
                    <Ticket className="h-4 w-4" /> Conseguir entradas
                  </a>
                )}
                <a
                  href={settings['site.whatsapp']}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="btn-ghost"
                >
                  Reservar mesa
                </a>
                <a
                  href={directionsLink(settings)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="btn-quiet"
                >
                  <MapPin className="h-4 w-4" /> Cómo llegar
                </a>
              </div>
            </Reveal>

            <Reveal delay={0.1} className="order-1 lg:order-2">
              <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-ink-line shadow-card lg:ml-auto lg:mr-0">
                {event.posterUrl || event.imageUrl ? (
                  <img
                    src={event.posterUrl ?? event.imageUrl!}
                    alt={`Afiche de ${event.title}`}
                    className="aspect-[3/4] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[3/4] w-full items-center justify-center bg-ink-raised">
                    <span className="px-8 text-center font-display text-3xl text-bone/30">
                      {event.title}
                    </span>
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </header>

        {/* Descripción e info adicional */}
        <section className="border-t border-ink-line py-20">
          <div className="container-x grid gap-12 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <Reveal>
              <h2 className="eyebrow">Sobre el show</h2>
              <div className="mt-6 space-y-5 text-base leading-relaxed text-bone-muted">
                {(event.description ?? 'Muy pronto vamos a compartir más detalles de esta noche.')
                  .split('\n')
                  .filter(Boolean)
                  .map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <aside className="surface p-6">
                <h2 className="eyebrow flex items-center gap-2">
                  <Info className="h-3.5 w-3.5" aria-hidden /> Información útil
                </h2>
                <ul className="mt-5 space-y-4 text-sm text-bone-muted">
                  {event.extraInfo && <li className="leading-relaxed">{event.extraInfo}</li>}
                  {event.capacity && <li>Capacidad de la sala: {event.capacity} personas.</li>}
                  <li className="flex gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blood-400" aria-hidden />
                    <span>
                      {settings['site.address']}
                      <br />
                      {settings['site.city']}
                    </span>
                  </li>
                  <li>{settings['site.hours.weekend']}</li>
                </ul>
                <div className="hairline my-6" />
                <p className="text-xs leading-relaxed text-bone-dim">
                  Las reservas se confirman por WhatsApp hasta agotar cupos. La cocina funciona
                  durante todo el show.
                </p>
              </aside>
            </Reveal>
          </div>
        </section>
      </article>

      {related.length > 0 && (
        <section className="border-t border-ink-line bg-ink-soft/50 py-20">
          <div className="container-x">
            <h2 className="display-md">También te puede interesar</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <EventCard key={item.id} event={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
