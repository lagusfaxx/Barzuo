import localFont from 'next/font/local';

/**
 * Tipografías autoalojadas: el build no depende de descargar nada de Google en
 * tiempo de compilación y el sitio no hace peticiones a terceros en runtime.
 *
 * - Playfair Display → titulares (eco del serif del logo).
 * - Oswald → etiquetas condensadas en versal ("RESTOBAR", navegación, botones).
 * - Inter → texto corrido e interfaces densas (POS, CMS).
 */

export const display = localFont({
  src: [{ path: '../../public/fonts/playfair-latin.woff2', weight: '400 900', style: 'normal' }],
  variable: '--font-display',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
  preload: true,
});

export const cond = localFont({
  src: [{ path: '../../public/fonts/oswald-latin.woff2', weight: '300 700', style: 'normal' }],
  variable: '--font-cond',
  display: 'swap',
  fallback: ['Arial Narrow', 'sans-serif'],
  preload: true,
});

export const sans = localFont({
  src: [{ path: '../../public/fonts/inter-latin.woff2', weight: '300 800', style: 'normal' }],
  variable: '--font-sans',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
  preload: true,
});

export const fontVariables = `${display.variable} ${cond.variable} ${sans.variable}`;
