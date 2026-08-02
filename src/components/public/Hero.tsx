'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { formatTime, MONTHS_ES } from '@/lib/utils';

interface HeroProps {
  tagline: string;
  address: string;
  heroImage: string;
  nextEvent: {
    slug: string;
    title: string;
    subtitle: string | null;
    startsAt: string;
    imageUrl: string | null;
  } | null;
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/**
 * Portada.
 *
 * En vez de un eslogan abstracto, lo primero que se ve después de la marca es
 * qué banda toca y cuándo: es la información por la que alguien entra a la web
 * de un bar con escenario.
 */
export function Hero({ tagline, address, heroImage, nextEvent }: HeroProps) {
  const reduced = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;

  const date = nextEvent ? new Date(nextEvent.startsAt) : null;
  const cuando = date
    ? `${DIAS[date.getDay()]} ${date.getDate()} de ${MONTHS_ES[date.getMonth()].toLowerCase()}`
    : null;

  return (
    <section className="relative flex min-h-[100svh] items-center overflow-hidden">
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt=""
          aria-hidden
          className="h-full w-full scale-105 object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/50" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/60" />
        <div aria-hidden className="absolute inset-0 bg-grain opacity-[0.07] mix-blend-overlay" />
      </div>

      <div className="container-x relative z-10 grid items-center gap-12 py-28 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0.3 : 0.9, ease }}
          >
            <Logo className="w-[min(84vw,24rem)]" />
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-7 font-cond text-xs uppercase tracking-[0.3em] text-bone-muted"
          >
            {tagline}
          </motion.p>

          {nextEvent && date ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.42, ease }}
              className="mt-10"
            >
              <p className="flex items-center gap-3 font-cond text-sm uppercase tracking-[0.22em] text-blood-400">
                <span className="inline-block h-2 w-2 animate-pulse-ring rounded-full bg-blood-500" />
                Próximo show · {cuando}, {formatTime(date)}
              </p>
              <h1 className="display-lg mt-4 text-balance">
                <Link href={`/eventos/${nextEvent.slug}`} className="hover:text-blood-300">
                  {nextEvent.title}
                </Link>
              </h1>
              {nextEvent.subtitle && (
                <p className="mt-3 font-display text-xl text-bone-muted sm:text-2xl">
                  {nextEvent.subtitle}
                </p>
              )}
            </motion.div>
          ) : (
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.42, ease }}
              className="display-lg mt-10 text-balance"
            >
              Bar, cocina y escenario
            </motion.h1>
          )}

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.55 }}
            className="mt-8 max-w-lg text-base leading-relaxed text-bone-muted"
          >
            {address}. Abierto de miércoles a domingo, con la cocina funcionando durante todo el
            show.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.66, ease }}
            className="mt-9 flex flex-col gap-3 sm:flex-row"
          >
            <Link href="/eventos" className="btn-primary w-full sm:w-auto">
              Toda la cartelera
            </Link>
            <Link href="/menu" className="btn-ghost w-full sm:w-auto">
              Ver la carta
            </Link>
          </motion.div>
        </div>

        {/* El afiche del próximo show, apenas torcido como si estuviera pegado
            en la pared del bar. */}
        {nextEvent?.imageUrl && (
          <motion.div
            initial={{ opacity: 0, y: 30, rotate: -4 }}
            animate={{ opacity: 1, y: 0, rotate: -2.5 }}
            transition={{ duration: reduced ? 0.3 : 1.1, delay: 0.5, ease }}
            className="hidden lg:block"
          >
            <Link
              href={`/eventos/${nextEvent.slug}`}
              aria-label={`Ver ${nextEvent.title}`}
              className="block w-[19rem] overflow-hidden rounded-lg border border-ink-line shadow-card transition-transform duration-500 hover:rotate-0 hover:scale-[1.02] xl:w-[22rem]"
            >
              <img
                src={nextEvent.imageUrl}
                alt={`Afiche de ${nextEvent.title}`}
                className="aspect-[3/4] w-full object-cover"
              />
            </Link>
          </motion.div>
        )}
      </div>

      <motion.a
        href="#cartelera"
        aria-label="Ir a la cartelera"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.3, duration: 0.8 }}
        className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2 rounded-full border border-ink-line p-3 text-bone-muted transition-colors hover:border-blood-600 hover:text-bone"
      >
        <motion.span
          animate={reduced ? {} : { y: [0, 5, 0] }}
          transition={{ repeat: Infinity, duration: 2.2 }}
          className="block"
        >
          <ArrowDown className="h-4 w-4" />
        </motion.span>
      </motion.a>
    </section>
  );
}
