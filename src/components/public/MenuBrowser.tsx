'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { Badge, EmptyState } from '@/components/ui';
import { cn, formatMoney } from '@/lib/utils';

export interface MenuProductView {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  imageUrl?: string | null;
  available: boolean;
  featured: boolean;
  allergens?: string | null;
}

export interface MenuCategoryView {
  id: string;
  name: string;
  slug: string;
  icon?: string | null;
  description?: string | null;
  products: MenuProductView[];
}

/**
 * Carta pública: navegación por categorías con barra pegajosa, buscador y
 * resaltado de la sección visible mientras se hace scroll.
 */
export function MenuBrowser({ categories }: { categories: MenuCategoryView[] }) {
  const [query, setQuery] = useState('');
  const [activeSlug, setActiveSlug] = useState(categories[0]?.slug ?? '');
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories
      .map((c) => ({
        ...c,
        products: c.products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.description ?? '').toLowerCase().includes(q),
        ),
      }))
      .filter((c) => c.products.length > 0);
  }, [categories, query]);

  // Resalta en la barra la categoría que se está mirando.
  useEffect(() => {
    if (query) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible?.target.id) setActiveSlug(visible.target.id);
      },
      { rootMargin: '-140px 0px -65% 0px', threshold: 0 },
    );
    for (const el of Object.values(sectionRefs.current)) if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [query, filtered.length]);

  const totalResults = filtered.reduce((acc, c) => acc + c.products.length, 0);

  return (
    <>
      <div className="sticky top-[68px] z-30 border-b border-ink-line bg-ink/90 backdrop-blur-xl">
        <div className="container-x flex flex-col gap-3 py-4 lg:flex-row lg:items-center">
          <nav
            aria-label="Categorías de la carta"
            /* Degradado al borde derecho: indica que la lista sigue al costado */
            className="no-scrollbar -mx-1 min-w-0 flex-1 overflow-x-auto
              [mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)]
              lg:[mask-image:none]"
          >
            <ul className="flex gap-2 px-1">
              {categories.map((c) => (
                <li key={c.id}>
                  <a
                    href={`#${c.slug}`}
                    onClick={() => setQuery('')}
                    className={cn(
                      'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2',
                      'font-cond text-xs uppercase tracking-[0.16em] transition-all',
                      activeSlug === c.slug && !query
                        ? 'border-blood-600 bg-blood-900/40 text-bone'
                        : 'border-ink-line text-bone-muted hover:border-blood-700 hover:text-bone',
                    )}
                  >
                    {c.icon && <span aria-hidden>{c.icon}</span>}
                    {c.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="relative lg:w-72 lg:shrink-0">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-bone-dim" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar en la carta…"
              aria-label="Buscar productos en la carta"
              className="field py-2.5 pl-10 pr-9 text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-bone-dim hover:text-bone"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="container-x py-16 sm:py-20">
        {query && (
          <p className="mb-10 font-cond text-sm uppercase tracking-[0.16em] text-bone-muted">
            {totalResults === 0
              ? 'Sin resultados'
              : `${totalResults} ${totalResults === 1 ? 'resultado' : 'resultados'} para “${query}”`}
          </p>
        )}

        {filtered.length === 0 ? (
          <EmptyState
            title="No encontramos nada con esa búsqueda"
            description="Probá con otro nombre, o mirá las categorías completas."
            action={
              <button type="button" className="btn-ghost mt-2" onClick={() => setQuery('')}>
                Ver toda la carta
              </button>
            }
          />
        ) : (
          <div className="space-y-20">
            {filtered.map((category) => (
              <section
                key={category.id}
                id={category.slug}
                ref={(el) => {
                  sectionRefs.current[category.slug] = el;
                }}
                className="scroll-mt-36"
              >
                <header className="flex items-end justify-between gap-6 border-b border-ink-line pb-5">
                  <div>
                    <h2 className="display-md flex items-center gap-3">
                      {category.icon && <span aria-hidden>{category.icon}</span>}
                      {category.name}
                    </h2>
                    {category.description && (
                      <p className="mt-2 max-w-xl text-sm text-bone-muted">{category.description}</p>
                    )}
                  </div>
                  <span className="hidden shrink-0 font-cond text-xs uppercase tracking-[0.16em] text-bone-dim sm:block">
                    {category.products.length} productos
                  </span>
                </header>

                <ul className="mt-8 grid gap-4 md:grid-cols-2">
                  {category.products.map((product, i) => (
                    <motion.li
                      key={product.id}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-40px' }}
                      transition={{ duration: 0.5, delay: Math.min(i, 6) * 0.05 }}
                      className={cn(
                        'group flex gap-4 rounded-2xl border border-ink-line bg-ink-soft/60 p-4',
                        'transition-all duration-300 hover:border-blood-700/60 hover:bg-ink-soft',
                        !product.available && 'opacity-55',
                      )}
                    >
                      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-ink-line bg-ink-raised sm:h-28 sm:w-28">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-2xl text-bone-dim">
                            ◆
                          </div>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-3">
                          <h3 className="font-display text-lg leading-tight text-bone">
                            {product.name}
                          </h3>
                          <span className="shrink-0 font-cond text-base text-blood-400">
                            {formatMoney(product.price)}
                          </span>
                        </div>

                        {product.description && (
                          <p className="mt-1.5 text-sm leading-relaxed text-bone-muted">
                            {product.description}
                          </p>
                        )}

                        <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                          {product.featured && (
                            <Badge tone="gold">
                              <Star className="h-3 w-3" aria-hidden /> Recomendado
                            </Badge>
                          )}
                          {!product.available && <Badge tone="neutral">Sin stock</Badge>}
                          {product.allergens && (
                            <span className="text-[11px] text-bone-dim">
                              Alérgenos: {product.allergens}
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
