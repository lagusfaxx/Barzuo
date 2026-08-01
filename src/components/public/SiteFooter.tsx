import Link from 'next/link';
import { Instagram, Facebook, MessageCircle, MapPin, Phone, Mail } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import type { SiteSettings } from '@/lib/site';

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-ink-line bg-ink-soft">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[120%] -translate-x-1/2 rounded-full bg-blood-900/25 blur-[120px]"
      />

      <div className="container-x relative grid gap-12 py-16 md:grid-cols-[1.2fr_1fr_1fr] md:py-20">
        <div>
          <Logo className="w-full max-w-[16rem]" />
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-bone-muted">
            {settings['site.tagline']}. Cocina de bar, coctelería de autor y un escenario que se
            enciende todas las semanas.
          </p>
          <div className="mt-6 flex gap-3">
            <a
              href={settings['site.instagram']}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Instagram"
              className="rounded-full border border-ink-line p-2.5 text-bone-muted transition-all hover:border-blood-600 hover:text-bone"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <a
              href={settings['site.facebook']}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="Facebook"
              className="rounded-full border border-ink-line p-2.5 text-bone-muted transition-all hover:border-blood-600 hover:text-bone"
            >
              <Facebook className="h-4 w-4" />
            </a>
            <a
              href={settings['site.whatsapp']}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="WhatsApp"
              className="rounded-full border border-ink-line p-2.5 text-bone-muted transition-all hover:border-blood-600 hover:text-bone"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
          </div>
        </div>

        <nav aria-label="Enlaces del sitio">
          <h3 className="eyebrow">Navegación</h3>
          <ul className="mt-5 space-y-3 text-sm">
            {[
              { href: '/eventos', label: 'Cartelera completa' },
              { href: '/menu', label: 'Nuestra carta' },
              { href: '/#nosotros', label: 'El bar' },
              { href: '/#galeria', label: 'Galería' },
              { href: '/#ubicacion', label: 'Cómo llegar' },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-bone-muted transition-colors hover:text-bone">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h3 className="eyebrow">Dónde estamos</h3>
          <ul className="mt-5 space-y-4 text-sm text-bone-muted">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blood-400" />
              <span>
                {settings['site.address']}
                <br />
                {settings['site.city']}
              </span>
            </li>
            <li className="flex gap-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blood-400" />
              <a href={`tel:${settings['site.phone'].replace(/\s/g, '')}`} className="hover:text-bone">
                {settings['site.phone']}
              </a>
            </li>
            <li className="flex gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blood-400" />
              <a href={`mailto:${settings['site.email']}`} className="hover:text-bone">
                {settings['site.email']}
              </a>
            </li>
          </ul>

          <h3 className="eyebrow mt-8">Horarios</h3>
          <ul className="mt-4 space-y-2 text-sm text-bone-muted">
            <li>{settings['site.hours.week']}</li>
            <li>{settings['site.hours.weekend']}</li>
            <li>{settings['site.hours.sunday']}</li>
          </ul>
        </div>
      </div>

      <div className="hairline" />

      <div className="container-x flex flex-col items-center justify-between gap-3 py-6 text-xs text-bone-dim sm:flex-row">
        <p>© {year} BARZUO Restobar. Todos los derechos reservados.</p>
        <Link href="/login" className="transition-colors hover:text-bone-muted">
          Acceso del personal
        </Link>
      </div>
    </footer>
  );
}
