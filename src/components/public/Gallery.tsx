'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface GalleryItem {
  id: string;
  url: string;
  caption?: string | null;
}

/** Mosaico con lightbox accesible (flechas, Escape y navegación cíclica). */
export function Gallery({ images }: { images: GalleryItem[] }) {
  const [index, setIndex] = useState<number | null>(null);

  const close = useCallback(() => setIndex(null), []);
  const next = useCallback(
    () => setIndex((i) => (i === null ? null : (i + 1) % images.length)),
    [images.length],
  );
  const prev = useCallback(
    () => setIndex((i) => (i === null ? null : (i - 1 + images.length) % images.length)),
    [images.length],
  );

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [index, close, next, prev]);

  if (images.length === 0) return null;

  const active = index === null ? null : images[index];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {images.map((image, i) => (
          <motion.button
            key={image.id}
            type="button"
            onClick={() => setIndex(i)}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, delay: (i % 4) * 0.08, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'group relative overflow-hidden rounded-xl border border-ink-line',
              // Ritmo visual: la primera y la sexta ocupan el doble de alto
              i === 0 || i === 5 ? 'row-span-2 aspect-square lg:aspect-[3/4]' : 'aspect-[4/3]',
            )}
            aria-label={image.caption ? `Ampliar: ${image.caption}` : 'Ampliar imagen'}
          >
            <img
              src={image.url}
              alt={image.caption ?? ''}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent opacity-70 transition-opacity group-hover:opacity-95" />
            {image.caption && (
              <span className="absolute inset-x-0 bottom-0 translate-y-2 p-3 text-left font-cond text-xs uppercase tracking-[0.16em] text-bone opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                {image.caption}
              </span>
            )}
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label={active.caption ?? 'Imagen ampliada'}
            className="fixed inset-0 z-[150] flex items-center justify-center bg-ink/95 p-4 backdrop-blur"
            onClick={close}
          >
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar"
              className="absolute right-5 top-5 rounded-full border border-ink-line p-3 text-bone-muted transition-colors hover:text-bone"
            >
              <X className="h-5 w-5" />
            </button>

            <button
              type="button"
              aria-label="Anterior"
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              className="absolute left-3 rounded-full border border-ink-line p-3 text-bone-muted transition-colors hover:text-bone sm:left-8"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <motion.figure
              key={active.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="max-h-[85vh] max-w-5xl"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={active.url}
                alt={active.caption ?? ''}
                className="max-h-[76vh] w-full rounded-xl object-contain"
              />
              {active.caption && (
                <figcaption className="mt-4 text-center font-cond text-sm uppercase tracking-[0.2em] text-bone-muted">
                  {active.caption}
                </figcaption>
              )}
            </motion.figure>

            <button
              type="button"
              aria-label="Siguiente"
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              className="absolute right-3 rounded-full border border-ink-line p-3 text-bone-muted transition-colors hover:text-bone sm:right-8"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
