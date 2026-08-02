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
  /* Token público de Mapbox (pk.*). Se puede cargar desde el CMS o dejarlo
     vacío y definir MAPBOX_TOKEN como variable de entorno. */
  'site.mapbox.token': '',
  /* Banner de portada. Se puede reemplazar desde el panel sin tocar código. */
  'site.hero.image': '/demo/hero.svg',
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

/**
 * Token público de Mapbox para el mapa de la web.
 *
 * Prioriza el valor cargado desde el panel (permite cambiarlo sin redesplegar)
 * y cae en la variable de entorno. Devuelve null si no hay ninguno, y en ese
 * caso la sección de ubicación muestra su tarjeta de respaldo.
 *
 * Debe ser un token PÚBLICO (`pk.`), restringido por dominio en el panel de
 * Mapbox. Un token secreto (`sk.`) nunca debe llegar al navegador.
 */
export function getMapboxToken(settings: SiteSettings): string | null {
  const fromSettings = settings['site.mapbox.token']?.trim();
  const fromEnv = process.env.MAPBOX_TOKEN?.trim();
  const token = fromSettings || fromEnv || '';

  if (!token) return null;
  if (token.startsWith('sk.')) {
    console.error(
      '[mapbox] se configuró un token secreto (sk.). Se ignora: usá un token público (pk.).',
    );
    return null;
  }
  return token;
}
