import Link from 'next/link';
import { ArrowRight, Sparkles, Music4, GlassWater, Users } from 'lucide-react';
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
      select: { id: true, name: true, icon: true, slug: true, _count: { select: { products: true } } },
    }),
    getSiteSettings(),
  ]);

  return { events, featuredProducts, gallery, categories, settings };
}

export default async function HomePage() {
  const { events, featuredProducts, gallery, categories, settings } = await getHomeData();

  const highlights = [
    { Icon: Music4, title: 'Tributos y bandas', text: 'Shows en vivo todas las semanas, con sonido e iluminación propios.' },
    { Icon: GlassWater, title: 'Coctelería de autor', text: 'Clásicos bien ejecutados y creaciones de la casa en la barra.' },
    { Icon: Users, title: 'Para compartir', text: 'Tablas, picadas y cocina de bar pensada para la mesa entera.' },
    { Icon: Sparkles, title: 'Eventos privados', text: 'Cumpleaños, after office y despedidas con la sala reservada.' },
  ];

  return (
    <>
      <Hero
        tagline={settings['site.tagline']}
        address={settings['site.address']}
        nextEvents={events.slice(0, 5).map((e) => ({
          id: e.id,
          slug: e.slug,
          title: e.title,
          startsAt: e.startsAt.toISOString(),
        }))}
      />

      {/* --- Próximos eventos ------------------------------------------------ */}
      <section id="proximos" className="scroll-mt-24 py-24 sm:py-32">
        <div className="container-x">
          <SectionHeading
            eyebrow="Cartelera"
            title="Lo que viene en BARZUO"
            description="Tributos, bandas invitadas, karaoke y DJ sets. La agenda se actualiza todas las semanas."
            action={
              <Link href="/eventos" className="btn-ghost">
                Calendario completo <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />

          {events.length === 0 ? (
            <EmptyState
              className="mt-14"
              title="Todavía no hay fechas confirmadas"
              description="Estamos cerrando la próxima tanda de shows. Seguinos en redes para enterarte primero."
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
            <RevealGroup className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((event, i) => (
                <RevealItem key={event.id}>
                  <EventCard event={event} priority={i < 3} />
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        </div>
      </section>

      {/* --- El bar ---------------------------------------------------------- */}
      <section id="nosotros" className="relative scroll-mt-24 overflow-hidden py-24 sm:py-32">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-40 top-1/4 h-96 w-96 rounded-full bg-blood-900/25 blur-[130px]"
        />
        <div className="container-x relative grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <div className="relative">
              <div className="overflow-hidden rounded-2xl border border-ink-line">
                <img
                  src="/demo/about.svg"
                  alt="El ambiente de BARZUO durante un show"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <div className="surface-raised absolute -bottom-8 -right-4 hidden w-52 p-5 text-center sm:block">
                <p className="font-display text-4xl text-blood-500">2024</p>
                <p className="eyebrow mt-1 text-bone-muted">Est. en Montevideo</p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.12}>
            <p className="eyebrow flex items-center gap-3">
              <span className="h-px w-8 bg-blood-600" aria-hidden /> El bar
            </p>
            <h2 className="display-md mt-4 text-balance">
              Un restobar con <span className="text-blood-500">escenario propio</span>
            </h2>
            <p className="mt-6 text-base leading-relaxed text-bone-muted">
              {settings['site.about']}
            </p>

            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {highlights.map(({ Icon, title, text }) => (
                <div
                  key={title}
                  className="group rounded-xl border border-ink-line p-5 transition-colors hover:border-blood-700/60 hover:bg-blood-900/10"
                >
                  <Icon className="h-5 w-5 text-blood-500 transition-transform duration-300 group-hover:scale-110" />
                  <h3 className="mt-3 font-cond text-sm uppercase tracking-[0.16em] text-bone">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-bone-muted">{text}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* --- Carta destacada ------------------------------------------------- */}
      <section id="carta" className="scroll-mt-24 border-y border-ink-line bg-ink-soft/60 py-24 sm:py-32">
        <div className="container-x">
          <SectionHeading
            eyebrow="La carta"
            title="Para acompañar la noche"
            description="Cocina de bar sin vueltas y una barra que trabaja en serio. Estos son los favoritos de la casa."
            action={
              <Link href="/menu" className="btn-ghost">
                Ver carta completa <ArrowRight className="h-4 w-4" />
              </Link>
            }
          />

          {categories.length > 0 && (
            <Reveal className="mt-10 flex flex-wrap gap-2.5">
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/menu#${c.slug}`}
                  className="rounded-full border border-ink-line px-4 py-2 font-cond text-xs uppercase tracking-[0.16em] text-bone-muted transition-all hover:border-blood-600 hover:bg-blood-900/20 hover:text-bone"
                >
                  {c.icon && <span className="mr-1.5">{c.icon}</span>}
                  {c.name}
                  <span className="ml-1.5 text-bone-dim">{c._count.products}</span>
                </Link>
              ))}
            </Reveal>
          )}

          {featuredProducts.length === 0 ? (
            <EmptyState
              className="mt-12"
              title="La carta se está actualizando"
              description="Volvé en un rato o consultanos por WhatsApp."
            />
          ) : (
            <RevealGroup className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProducts.map((product) => (
                <RevealItem key={product.id}>
                  <article className="group flex h-full gap-4 rounded-2xl border border-ink-line bg-ink p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-blood-700/60">
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-ink-line bg-ink-raised">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-2xl text-bone-dim">
                          ◆
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="eyebrow text-bone-dim">{product.category.name}</p>
                      <h3 className="mt-1 font-display text-lg leading-tight text-bone">
                        {product.name}
                      </h3>
                      {product.description && (
                        <p className="mt-1.5 line-clamp-2 text-sm text-bone-muted">
                          {product.description}
                        </p>
                      )}
                      <p className="mt-2 font-cond text-base text-blood-400">
                        {formatMoney(product.price)}
                      </p>
                    </div>
                  </article>
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        </div>
      </section>

      {/* --- Galería --------------------------------------------------------- */}
      <section id="galeria" className="scroll-mt-24 py-24 sm:py-32">
        <div className="container-x">
          <SectionHeading
            eyebrow="Galería"
            title="Así se vive BARZUO"
            description="Noches de escenario lleno, barra trabajando y público cantando de principio a fin."
            align="center"
          />
          <div className="mt-14">
            {gallery.length > 0 ? (
              <Gallery images={gallery} />
            ) : (
              <EmptyState
                title="Todavía no cargamos fotos"
                description="Muy pronto vas a poder ver acá las mejores noches del bar."
              />
            )}
          </div>
        </div>
      </section>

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
