'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, Instagram, Facebook } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/', label: 'Inicio' },
  { href: '/eventos', label: 'Cartelera' },
  { href: '/menu', label: 'Carta' },
  { href: '/#nosotros', label: 'El bar' },
  { href: '/#galeria', label: 'Galería' },
  { href: '/#ubicacion', label: 'Ubicación' },
];

export function SiteNav({ instagram, facebook }: { instagram: string; facebook: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-all duration-500',
          scrolled
            ? 'border-b border-ink-line bg-ink/85 py-2 backdrop-blur-xl'
            : 'border-b border-transparent py-4',
        )}
      >
        <nav className="container-x flex items-center justify-between gap-6">
          <Link href="/" aria-label="BARZUO — inicio" className="shrink-0">
            <Logo
              variant="wordmark"
              className={cn('transition-all duration-500', scrolled ? 'h-8' : 'h-10')}
            />
          </Link>

          <ul className="hidden items-center gap-6 lg:flex xl:gap-8">
            {LINKS.map((link) => {
              const active = link.href === pathname;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cn(
                      'link-underline whitespace-nowrap font-cond text-sm uppercase tracking-[0.2em] transition-colors',
                      active ? 'text-bone' : 'text-bone-muted hover:text-bone',
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="hidden items-center gap-3 lg:flex">
            <a
              href={instagram}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Instagram de BARZUO"
              className="rounded-full border border-ink-line p-2 text-bone-muted transition-all hover:border-blood-600 hover:text-bone"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <a
              href={facebook}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Facebook de BARZUO"
              className="rounded-full border border-ink-line p-2 text-bone-muted transition-all hover:border-blood-600 hover:text-bone"
            >
              <Facebook className="h-4 w-4" />
            </a>
            <Link href="/eventos" className="btn-primary whitespace-nowrap text-xs">
              Ver cartelera
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            className="touch-target rounded-full border border-ink-line p-2.5 text-bone lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 flex flex-col bg-ink/98 pt-24 backdrop-blur-xl lg:hidden"
          >
            <ul className="container-x flex flex-col gap-1">
              {LINKS.map((link, i) => (
                <motion.li
                  key={link.href}
                  initial={{ opacity: 0, x: -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + i * 0.05, duration: 0.35 }}
                  className="border-b border-ink-line/60"
                >
                  <Link
                    href={link.href}
                    className="block py-5 font-display text-3xl text-bone transition-colors hover:text-blood-400"
                  >
                    {link.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
            <div className="container-x mt-auto flex items-center gap-4 pb-10 pt-8">
              <a href={instagram} target="_blank" rel="noreferrer noopener" className="btn-ghost flex-1">
                <Instagram className="h-4 w-4" /> Instagram
              </a>
              <a href={facebook} target="_blank" rel="noreferrer noopener" className="btn-ghost flex-1">
                <Facebook className="h-4 w-4" /> Facebook
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
