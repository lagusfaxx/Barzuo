import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { prisma } from '@/lib/db';
import { getSiteSettings, mapsLink, directionsLink, getMapboxToken } from '@/lib/site';
import { Hero } from '@/components/public/Hero';
import { SectionHeading } from '@/components/public/SectionHeading';
import { EventCard } from '@/components/public/EventCard';
import { Gallery } from '@/components/public/Gallery';
import { LocationSection } from '@/components/public/LocationSection';
import { Reveal, RevealGroup, RevealItem } from '@/components/motion/Reveal';
import { EmptyState } from '@/components/ui';
import { formatMoney } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function getHomeData() {
  const now = new Date();

  const [events, featuredProducts, gallery, categories, settings] = await Promise.all([
    prisma.event.findMany({
      where: { status: { in: ['PUBLISHED', 'SOLD_OUT'] }, startsAt: { gte: now } },
      orderBy: { startsAt: 'asc' },
      take: 6,
      include: { category: { select: { name: true, color: true } } },
    }),
    prisma.menuProduct.findMany({
      where: { featured: true, available: true, publicVisible: true },
      orderBy: [{ category: { position: 'asc' } }, { position: 'asc' }],
      take: 6,
      include: { category: { select: { name: true } } },
    }),
    prisma.galleryImage.findMany({
      where: { active: true },
      orderBy: [{ position: 'asc' }],
      take: 6,
    }),
    prisma.menuCategory.findMany({
      where: { active: true },
      orderBy: { position: 'asc' },
      select: { id: true, name: true, slug: true },
    }),
    getSiteSettings(),
  ]);

  return { events, featuredProducts, gallery, categories, settings };
}

export default async function HomePage() {
  const { events, featuredProducts, gallery, categories, settings } = await getHomeData();
  const next = events[0];

  return (
    <>
      <Hero
        tagline={settings['site.tagline']}
        address={settings['site.address']}
        heroImage={settings['site.hero.image'] || '/demo/hero.svg'}
        nextEvent={
          next
            ? {
                slug: next.slug,
                title: next.title,
                subtitle: next.subtitle,
                startsAt: next.startsAt.toISOString(),
                imageUrl: next.imageUrl,
              }
            : null
        }
      />

      {/* --- Cartelera ------------------------------------------------------- */}
      <section id="cartelera" className="scroll-mt-24 py-24 sm:py-28">
        <div className="container-x">
          <SectionHeading
            eyebrow="Cartelera"
            title="Lo que viene"
            action={
              <Link href="/eventos" className="btn-ghost">
                Calendario completo <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />

          {events.length === 0 ? (
            <EmptyState
              className="mt-12"
              title="Estamos cerrando las próximas fechas"
              description="Seguinos en Instagram: ahí se anuncian primero."
              action={
                <a
                  href={settings['site.instagram']}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="btn-ghost mt-2"
                >
                  Seguir en Instagram
                </a>
              }
            />
          ) : (
            <RevealGroup className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event, i) => (
                <RevealItem key={event.id}>
                  {/* Leve inclinación alternada: la cartelera se lee como una
                      pared de afiches, no como una grilla perfecta. */}
                  <EventCard event={event} priority={i < 3} tilt={i % 3 === 1 ? 'right' : 'left'} />
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        </div>
      </section>

      {/* --- El bar ---------------------------------------------------------- */}
      <section
        id="nosotros"
        className="relative scroll-mt-24 overflow-hidden border-y border-ink-line py-24 sm:py-28"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute -left-40 top-1/4 h-96 w-96 rounded-full bg-blood-900/20 blur-[130px]"
        />
        <div className="container-x relative grid items-start gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Reveal>
            <p className="eyebrow flex items-center gap-3">
              <span className="h-px w-8 bg-blood-600" aria-hidden /> El bar
            </p>
            <h2 className="display-md mt-4 max-w-md text-balance">
              Un restobar con escenario propio
            </h2>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-bone-muted">
              {settings['site.about']}
            </p>

            <dl className="mt-10 grid max-w-lg grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              {[
                { t: 'Dirección', d: settings['site.address'] },
                { t: 'Reservas', d: 'Por WhatsApp hasta agotar mesas' },
                { t: 'Cocina', d: 'Abierta durante todo el show' },
                { t: 'Escenario', d: 'Sonido e iluminación propios' },
              ].map(({ t, d }) => (
                <div key={t} className="border-t border-ink-line pt-3">
                  <dt className="font-cond text-[11px] uppercase tracking-[0.18em] text-blood-400">
                    {t}
                  </dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-bone-muted">{d}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-10 flex flex-wrap gap-3">
              <a
                href={settings['site.whatsapp']}
                target="_blank"
                rel="noreferrer noopener"
                className="btn-primary"
              >
                Reservar una mesa
              </a>
              <Link href="/menu" className="btn-quiet">
                Ver la carta
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="relative">
              <div className="overflow-hidden rounded-2xl border border-ink-line">
                <img
                  src="/demo/about.svg"
                  alt="El salón de BARZUO durante un show"
                  loading="lazy"
                  className="aspect-[4/5] w-full object-cover"
                />
              </div>
              <p className="absolute -bottom-4 left-6 right-6 rounded-xl border border-ink-line bg-ink/95 px-5 py-3 text-center font-cond text-xs uppercase tracking-[0.2em] text-bone-muted backdrop-blur sm:left-auto sm:right-6 sm:w-auto">
                Est. 2024 · Montevideo
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* --- Carta ----------------------------------------------------------- */}
      <section id="carta" className="scroll-mt-24 py-24 sm:py-28">
        <div className="container-x">
          <SectionHeading
            eyebrow="La carta"
            title="De la cocina y la barra"
            action={
              <Link href="/menu" className="btn-ghost">
                Carta completa <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />

          {categories.length > 0 && (
            <Reveal className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-y border-ink-line py-4">
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/menu#${c.slug}`}
                  className="font-cond text-xs uppercase tracking-[0.2em] text-bone-muted transition-colors hover:text-blood-400"
                >
                  {c.name}
                </Link>
              ))}
            </Reveal>
          )}

          {featuredProducts.length === 0 ? (
            <EmptyState className="mt-12" title="Estamos actualizando la carta" />
          ) : (
            /* Lista tipo carta impresa, con línea de puntos hasta el precio */
            <RevealGroup className="mt-10 grid gap-x-14 gap-y-1 md:grid-cols-2">
              {featuredProducts.map((product) => (
                <RevealItem key={product.id}>
                  <article className="group flex items-baseline gap-3 border-b border-ink-line/60 py-4">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg leading-tight text-bone transition-colors group-hover:text-blood-300">
                        {product.name}
                      </h3>
                      {product.description && (
                        <p className="mt-1 text-sm leading-relaxed text-bone-muted">
                          {product.description}
                        </p>
                      )}
                    </div>
                    <span
                      aria-hidden
                      className="mx-1 min-w-6 flex-1 translate-y-[-3px] border-b border-dotted border-ink-line"
                    />
                    <span className="shrink-0 font-cond text-base text-blood-400">
                      {formatMoney(product.price)}
                    </span>
                  </article>
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        </div>
      </section>

      {/* --- Galería --------------------------------------------------------- */}
      {gallery.length > 0 && (
        <section id="galeria" className="scroll-mt-24 border-t border-ink-line py-24 sm:py-28">
          <div className="container-x">
            <SectionHeading eyebrow="Fotos" title="Noches en BARZUO" />
            <div className="mt-12">
              <Gallery images={gallery} />
            </div>
          </div>
        </section>
      )}

      {/* --- Ubicación ------------------------------------------------------- */}
      <LocationSection
        address={settings['site.address']}
        city={settings['site.city']}
        phone={settings['site.phone']}
        email={settings['site.email']}
        lat={settings['site.maps.lat']}
        lng={settings['site.maps.lng']}
        hours={[
          settings['site.hours.week'],
          settings['site.hours.weekend'],
          settings['site.hours.sunday'],
        ]}
        socials={{
          instagram: settings['site.instagram'],
          facebook: settings['site.facebook'],
          whatsapp: settings['site.whatsapp'],
        }}
        mapsLink={mapsLink(settings)}
        directionsLink={directionsLink(settings)}
        mapboxToken={getMapboxToken(settings)}
      />
    </>
  );
}
