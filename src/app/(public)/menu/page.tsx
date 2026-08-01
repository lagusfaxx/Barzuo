import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { getSiteSettings } from '@/lib/site';
import { MenuBrowser } from '@/components/public/MenuBrowser';
import { EmptyState } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Carta',
  description:
    'La carta de BARZUO: cervezas, coctelería de autor, destilados, tablas para compartir, hamburguesas y postres.',
};

export default async function MenuPage() {
  const [categories, settings] = await Promise.all([
    prisma.menuCategory.findMany({
      where: { active: true },
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
      include: {
        products: {
          where: { publicVisible: true },
          orderBy: [{ position: 'asc' }, { name: 'asc' }],
        },
      },
    }),
    getSiteSettings(),
  ]);

  const visible = categories
    .filter((c) => c.products.length > 0)
    .map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      icon: c.icon,
      description: c.description,
      products: c.products.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: Number(p.price),
        imageUrl: p.imageUrl,
        available: p.available,
        featured: p.featured,
        allergens: p.allergens,
      })),
    }));

  return (
    <>
      <header className="relative overflow-hidden border-b border-ink-line pb-14 pt-36 sm:pt-44">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-96 w-[46rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blood-900/30 blur-[120px]"
        />
        <div className="container-x relative text-center">
          <p className="eyebrow">La carta</p>
          <h1 className="display-lg mt-5">Nuestra carta</h1>
          <p className="mx-auto mt-5 max-w-2xl text-balance text-base leading-relaxed text-bone-muted">
            Cocina de bar para compartir, barra con coctelería trabajada y una selección de cervezas
            que cambia con la temporada. Precios en pesos uruguayos.
          </p>
        </div>
      </header>

      {visible.length === 0 ? (
        <div className="container-x py-24">
          <EmptyState
            title="La carta se está actualizando"
            description="Estamos cargando los productos. Volvé en un rato o consultanos por WhatsApp."
            action={
              <a
                href={settings['site.whatsapp']}
                target="_blank"
                rel="noreferrer noopener"
                className="btn-ghost mt-2"
              >
                Escribinos
              </a>
            }
          />
        </div>
      ) : (
        <MenuBrowser categories={visible} />
      )}
    </>
  );
}
