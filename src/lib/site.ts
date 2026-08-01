import 'server-only';
import { prisma } from './db';

/** Valores por defecto: el sitio se ve completo aunque la tabla esté vacía. */
const DEFAULTS = {
  'site.address': 'Av. Presidente José Batlle Y Ordóñez 3714',
  'site.city': 'Montevideo, Uruguay',
  'site.phone': '+598 99 000 000',
  'site.email': 'hola@barzuo.uy',
  'site.instagram': 'https://instagram.com/barzuo',
  'site.facebook': 'https://facebook.com/barzuo',
  'site.whatsapp': 'https://wa.me/59899000000',
  'site.tagline': 'Restobar · Tributos y música en vivo',
  'site.about':
    'BARZUO nació en 2024 con una idea simple: que salir a comer algo y salir a ver música sean la misma noche.',
  'site.hours.week': 'Miércoles a jueves · 19:00 – 02:00',
  'site.hours.weekend': 'Viernes y sábados · 19:00 – 05:00',
  'site.hours.sunday': 'Domingos · 19:00 – 01:00',
  'site.maps.lat': '-34.8756',
  'site.maps.lng': '-56.1512',
} as const;

export type SiteSettings = Record<keyof typeof DEFAULTS, string> & Record<string, string>;

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const rows = await prisma.siteSetting.findMany();
    return { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  } catch (error) {
    console.error('[site] no se pudo leer la configuración, se usan valores por defecto:', error);
    return { ...DEFAULTS };
  }
}

/** Enlace a Google Maps con la dirección real del local. */
export function mapsLink(settings: SiteSettings) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${settings['site.address']}, ${settings['site.city']}`,
  )}`;
}

/** Enlace de navegación paso a paso. */
export function directionsLink(settings: SiteSettings) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${settings['site.address']}, ${settings['site.city']}`,
  )}`;
}
