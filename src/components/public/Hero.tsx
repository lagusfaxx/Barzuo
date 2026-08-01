'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, CalendarDays, UtensilsCrossed } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { formatDateShort, formatTime } from '@/lib/utils';

interface HeroProps {
  tagline: string;
  address: string;
  nextEvents: { id: string; slug: string; title: string; startsAt: string }[];
}

export function Hero({ tagline, address, nextEvents }: HeroProps) {
  const reduced = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <section className="relative flex min-h-[100svh] items-center overflow-hidden">
      {/* Telón de fondo: imagen ambiental + halos de color + grano */}
      <div className="absolute inset-0">
        <img
          src="/demo/hero.svg"
          alt=""
          aria-hidden
          className="h-full w-full scale-105 object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/60 to-ink" />
        <div
          aria-hidden
          className="absolute left-1/2 top-1/3 h-[36rem] w-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blood-800/25 blur-[140px]"
        />
        <div aria-hidden className="absolute inset-0 bg-grain opacity-[0.06] mix-blend-overlay" />
      </div>

      <div className="container-x relative z-10 py-32 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: reduced ? 0.3 : 1, ease }}
          className="mx-auto max-w-2xl"
        >
          <Logo className="mx-auto w-[min(86vw,26rem)] lg:w-[32rem]" />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35, ease }}
          className="eyebrow mt-8 text-bone-muted"
        >
          {tagline}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.45, ease }}
          className="display-lg mx-auto mt-6 max-w-4xl text-balance text-bone"
        >
          La noche suena <span className="text-blood-500">distinto</span> acá
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.55, ease }}
          className="mx-auto mt-6 max-w-xl text-balance text-base leading-relaxed text-bone-muted sm:text-lg"
        >
          Tributos, bandas en vivo y DJ sets todas las semanas. Cocina de bar para compartir y
          coctelería trabajada, en {address}.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.68, ease }}
          className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Link href="/eventos" className="btn-primary w-full sm:w-auto">
            <CalendarDays className="h-4 w-4" /> Ver cartelera
          </Link>
          <Link href="/menu" className="btn-ghost w-full sm:w-auto">
            <UtensilsCrossed className="h-4 w-4" /> Nuestra carta
          </Link>
        </motion.div>

        {/* Marquesina con los próximos shows */}
        {nextEvents.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.9 }}
            className="mt-16 overflow-hidden border-y border-ink-line/70 py-4"
          >
            <div className="flex w-max animate-marquee gap-12 motion-safe-only">
              {[...nextEvents, ...nextEvents].map((event, i) => (
                <Link
                  key={`${event.id}-${i}`}
                  href={`/eventos/${event.slug}`}
                  className="flex shrink-0 items-center gap-3 font-cond text-sm uppercase tracking-[0.2em] text-bone-muted transition-colors hover:text-bone"
                  aria-hidden={i >= nextEvents.length}
                  tabIndex={i >= nextEvents.length ? -1 : 0}
                >
                  <span className="text-blood-500">◆</span>
                  <span className="text-bone">{event.title}</span>
                  <span>
                    {formatDateShort(event.startsAt)} · {formatTime(event.startsAt)}
                  </span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      <motion.a
        href="#proximos"
        aria-label="Ir a los próximos eventos"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4, duration: 0.8 }}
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
