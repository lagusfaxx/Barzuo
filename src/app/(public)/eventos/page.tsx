import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { EventCalendar } from '@/components/public/EventCalendar';
import { EventCard } from '@/components/public/EventCard';
import { SectionHeading } from '@/components/public/SectionHeading';
import { RevealGroup, RevealItem } from '@/components/motion/Reveal';
import { EmptyState } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Cartelera y calendario de eventos',
  description:
    'Todos los shows de BARZUO: tributos, bandas en vivo, DJ sets, karaoke y stand up. Consultá el calendario y reservá tu mesa.',
};

export default async function EventsPage() {
  const now = new Date();

  const [upcoming, past] = await Promise.all([
    prisma.event.findMany({
      where: { status: { in: ['PUBLISHED', 'SOLD_OUT'] }, startsAt: { gte: now } },
      orderBy: { startsAt: 'asc' },
      include: { category: { select: { name: true, color: true } } },
    }),
    prisma.event.findMany({
      where: { status: { in: ['PUBLISHED', 'SOLD_OUT'] }, startsAt: { lt: now } },
      orderBy: { startsAt: 'desc' },
      take: 6,
      include: { category: { select: { name: true, color: true } } },
    }),
  ]);

  const calendarEvents = upcoming.map((e) => ({
    id: e.id,
    slug: e.slug,
    title: e.title,
    subtitle: e.subtitle,
    artist: e.artist,
    imageUrl: e.imageUrl,
    startsAt: e.startsAt.toISOString(),
    status: e.status,
    featured: e.featured,
    category: e.category,
  }));

  return (
    <>
      <header className="relative overflow-hidden border-b border-ink-line pb-16 pt-36 sm:pt-44">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-[28rem] w-[52rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blood-900/30 blur-[130px]"
        />
        <div className="container-x relative text-center">
          <p className="eyebrow">Agenda BARZUO</p>
          <h1 className="display-lg mt-5 text-balance">Cartelera</h1>
          <p className="mx-auto mt-5 max-w-2xl text-balance text-base leading-relaxed text-bone-muted">
            Tributos, bandas en vivo, DJ sets y noches temáticas. Elegí una fecha en el calendario o
            recorré todos los shows confirmados.
          </p>
        </div>
      </header>

      <section className="py-16 sm:py-20">
        <div className="container-x">
          {calendarEvents.length === 0 ? (
            <EmptyState
              title="Sin fechas confirmadas por ahora"
              description="Estamos armando la próxima temporada de shows. Escribinos por redes para enterarte primero."
            />
          ) : (
            <EventCalendar events={calendarEvents} />
          )}
        </div>
      </section>

      {upcoming.length > 0 && (
        <section id="todos" className="scroll-mt-24 border-t border-ink-line py-20 sm:py-24">
          <div className="container-x">
            <SectionHeading
              eyebrow="Todos los shows"
              title="Próximas fechas"
              description={`${upcoming.length} ${upcoming.length === 1 ? 'evento confirmado' : 'eventos confirmados'} en la cartelera.`}
            />
            <RevealGroup className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((event, i) => (
                <RevealItem key={event.id}>
                  <EventCard event={event} priority={i < 3} />
                </RevealItem>
              ))}
            </RevealGroup>
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section className="border-t border-ink-line bg-ink-soft/50 py-20 sm:py-24">
          <div className="container-x">
            <SectionHeading
              eyebrow="Archivo"
              title="Ya pasaron por el escenario"
              description="Un repaso por las últimas noches de BARZUO."
            />
            <RevealGroup className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {past.map((event) => (
                <RevealItem key={event.id}>
                  <EventCard event={event} className="opacity-70 hover:opacity-100" />
                </RevealItem>
              ))}
            </RevealGroup>
          </div>
        </section>
      )}
    </>
  );
}
