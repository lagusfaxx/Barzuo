/**
 * Genera el arte de demostración (afiches de eventos, galería y productos) como
 * SVG autocontenidos. Evita depender de servicios de imágenes externos: el sitio
 * se ve completo apenas se despliega, sin llamadas a terceros.
 *
 *   node scripts/generate-demo-art.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'public', 'demo');

const grain = (id) => `
  <filter id="${id}">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>`;

/** Afiche vertical de evento: focos, halo de color y tipografía grande. */
function poster({ title, sub, date, accent, accent2, seed }) {
  const w = 900;
  const h = 1200;
  const rand = mulberry(seed);

  // El cuerpo se ajusta al largo del título para que nunca toque el marco.
  // 0.66 aproxima el ancho medio de una versal en serif bold.
  const AVG_GLYPH = 0.66;
  const maxWidth = w - 200;
  const words = title.split(' ');
  const lines = words.length > 2 ? [words.slice(0, -1).join(' '), words.at(-1)] : [title];
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min(104, Math.floor(maxWidth / (longest * AVG_GLYPH)));

  const beams = Array.from({ length: 4 }, (_, i) => {
    const x = 150 + i * 200 + rand() * 40;
    return `<polygon points="${x},0 ${x + 46},0 ${x + 190 + rand() * 120},${h * 0.62} ${x - 30},${h * 0.62}"
      fill="url(#beam)" opacity="${(0.05 + rand() * 0.05).toFixed(3)}"/>`;
  }).join('');

  const rings = Array.from({ length: 3 }, (_, i) => {
    const r = 150 + i * 78;
    return `<circle cx="${w / 2}" cy="${h * 0.3}" r="${r}" fill="none" stroke="${accent}" stroke-width="1.2" opacity="${(0.3 - i * 0.08).toFixed(2)}"/>`;
  }).join('');

  const titleY = h * 0.63 - (lines.length - 1) * size * 0.5;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stop-color="#0b0b0e"/>
      <stop offset="60%" stop-color="#0e0e12"/>
      <stop offset="100%" stop-color="#050506"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="30%" r="52%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.75"/>
      <stop offset="55%" stop-color="${accent2}" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${accent2}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="${accent2}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="veil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#050506" stop-opacity="0"/>
      <stop offset="35%" stop-color="#050506" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="#050506" stop-opacity="0.97"/>
    </linearGradient>
    ${grain('g')}
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  ${beams}
  <ellipse cx="${w / 2}" cy="${h * 0.3}" rx="${w * 0.5}" ry="${h * 0.26}" fill="url(#halo)"/>
  ${rings}
  <circle cx="${w / 2}" cy="${h * 0.3}" r="96" fill="#050506" opacity="0.55"/>
  <circle cx="${w / 2}" cy="${h * 0.3}" r="96" fill="none" stroke="${accent}" stroke-width="2"/>
  <text x="${w / 2}" y="${h * 0.3 + 18}" text-anchor="middle" font-family="Georgia,serif"
    font-size="54" font-weight="700" fill="#f4f1ec" letter-spacing="4">BZ</text>

  <rect x="0" y="${h * 0.42}" width="${w}" height="${h * 0.58}" fill="url(#veil)"/>
  <rect width="${w}" height="${h}" filter="url(#g)" opacity="0.13"/>
  <rect x="44" y="44" width="${w - 88}" height="${h - 88}" fill="none" stroke="#f4f1ec" stroke-opacity="0.16"/>

  ${lines
    .map(
      (line, i) =>
        `<text x="${w / 2}" y="${titleY + i * size * 1.02}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif"
      font-size="${size}" font-weight="700" fill="#f4f1ec" letter-spacing="1">${esc(line)}</text>`,
    )
    .join('\n  ')}

  <text x="${w / 2}" y="${titleY + (lines.length - 1) * size * 1.02 + 56}" text-anchor="middle"
    font-family="Helvetica,Arial,sans-serif" font-size="26" fill="${accent}" letter-spacing="7">${esc(sub.toUpperCase())}</text>
  <line x1="${w * 0.33}" y1="${h * 0.775}" x2="${w * 0.67}" y2="${h * 0.775}" stroke="#f4f1ec" stroke-opacity="0.3"/>
  <text x="${w / 2}" y="${h * 0.835}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif"
    font-size="30" fill="#f4f1ec" fill-opacity="0.85" letter-spacing="5">${esc(date.toUpperCase())}</text>
  <text x="${w / 2}" y="${h * 0.915}" text-anchor="middle" font-family="Georgia,serif"
    font-size="34" fill="#b31226" letter-spacing="12" font-weight="700">BARZUO</text>
</svg>`;
}

/** Imagen apaisada para galería / secciones. */
function ambient({ accent, accent2, seed, label }) {
  const w = 1200;
  const h = 800;
  const rand = mulberry(seed);
  const dots = Array.from({ length: 60 }, () => {
    const x = rand() * w;
    const y = rand() * h;
    const r = 1 + rand() * 3.5;
    return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="${accent}" opacity="${(0.1 + rand() * 0.4).toFixed(2)}"/>`;
  }).join('');
  const bars = Array.from({ length: 26 }, (_, i) => {
    const bh = 40 + rand() * 320;
    return `<rect x="${i * 47 + 8}" y="${h - bh}" width="22" height="${bh}" fill="${i % 3 === 0 ? accent : accent2}" opacity="${(0.06 + rand() * 0.16).toFixed(2)}"/>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#08080a"/>
      <stop offset="100%" stop-color="#14141a"/>
    </linearGradient>
    <radialGradient id="spot" cx="35%" cy="20%" r="70%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="spot2" cx="80%" cy="80%" r="60%">
      <stop offset="0%" stop-color="${accent2}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${accent2}" stop-opacity="0"/>
    </radialGradient>
    ${grain('g')}
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  ${bars}
  <rect width="${w}" height="${h}" fill="url(#spot)"/>
  <rect width="${w}" height="${h}" fill="url(#spot2)"/>
  ${dots}
  <rect width="${w}" height="${h}" filter="url(#g)" opacity="0.18"/>
  ${
    label
      ? `<text x="60" y="${h - 56}" font-family="Helvetica,Arial,sans-serif" font-size="26"
      fill="#f4f1ec" fill-opacity="0.55" letter-spacing="8">${esc(label.toUpperCase())}</text>`
      : ''
  }
</svg>`;
}

/** Bodegón cuadrado para las fichas de producto. */
function product({ glyph, accent, seed }) {
  const s = 600;
  const rand = mulberry(seed);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="35%" r="75%">
      <stop offset="0%" stop-color="#1a1a20"/>
      <stop offset="100%" stop-color="#070708"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="42%" r="42%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    ${grain('g')}
  </defs>
  <rect width="${s}" height="${s}" fill="url(#bg)"/>
  <circle cx="${s / 2}" cy="${s * 0.44}" r="${s * 0.34}" fill="url(#glow)"/>
  <circle cx="${s / 2}" cy="${s * 0.44}" r="${s * 0.26}" fill="none" stroke="${accent}" stroke-opacity="0.5" stroke-width="1.5"/>
  <text x="${s / 2}" y="${s * 0.52}" text-anchor="middle" font-size="${s * 0.3}" >${glyph}</text>
  <rect width="${s}" height="${s}" filter="url(#g)" opacity="${(0.1 + rand() * 0.05).toFixed(2)}"/>
</svg>`;
}

function esc(str) {
  return String(str).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c],
  );
}

/** PRNG determinista: el arte generado es siempre el mismo. */
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const POSTERS = [
  { file: 'evento-soda.svg', title: 'ZONA DE PROMESAS', sub: 'Tributo a Soda Stereo', date: 'Viernes 22:00', accent: '#b31226', accent2: '#e15f6c' },
  { file: 'evento-queen.svg', title: 'KILLER QUEEN', sub: 'Tributo a Queen', date: 'Sábado 22:30', accent: '#c9a227', accent2: '#b31226' },
  { file: 'evento-redondos.svg', title: 'RITUAL', sub: 'Tributo a Los Redondos', date: 'Sábado 23:00', accent: '#8f0f1f', accent2: '#cf2a3c' },
  { file: 'evento-karaoke.svg', title: 'KARAOKE NIGHT', sub: 'Micrófono abierto', date: 'Miércoles 21:00', accent: '#7c3aed', accent2: '#b31226' },
  { file: 'evento-standup.svg', title: 'RISA NEGRA', sub: 'Stand up', date: 'Jueves 21:30', accent: '#0ea5a5', accent2: '#c9a227' },
  { file: 'evento-cumbia.svg', title: 'NOCHE LATINA', sub: 'DJ set en vivo', date: 'Viernes 00:00', accent: '#f97316', accent2: '#b31226' },
  { file: 'evento-rock.svg', title: 'ROCK NACIONAL', sub: 'Bandas invitadas', date: 'Sábado 21:00', accent: '#cf2a3c', accent2: '#f4f1ec' },
  { file: 'evento-jazz.svg', title: 'BLUE ROOM', sub: 'Jazz & Blues', date: 'Domingo 20:00', accent: '#3b82f6', accent2: '#c9a227' },
];

export const GALLERY = [
  { file: 'galeria-1.svg', accent: '#b31226', accent2: '#c9a227', label: 'En vivo' },
  { file: 'galeria-2.svg', accent: '#7c3aed', accent2: '#b31226', label: 'La barra' },
  { file: 'galeria-3.svg', accent: '#c9a227', accent2: '#cf2a3c', label: 'Escenario' },
  { file: 'galeria-4.svg', accent: '#0ea5a5', accent2: '#b31226', label: 'Tributos' },
  { file: 'galeria-5.svg', accent: '#f97316', accent2: '#8f0f1f', label: 'Noches' },
  { file: 'galeria-6.svg', accent: '#cf2a3c', accent2: '#f4f1ec', label: 'Público' },
];

export const HERO = { file: 'hero.svg', accent: '#b31226', accent2: '#c9a227' };
export const ABOUT = { file: 'about.svg', accent: '#8f0f1f', accent2: '#c9a227' };

export const PRODUCTS = [
  { file: 'prod-cerveza.svg', glyph: '🍺', accent: '#c9a227' },
  { file: 'prod-coctel.svg', glyph: '🍸', accent: '#cf2a3c' },
  { file: 'prod-whisky.svg', glyph: '🥃', accent: '#c9a227' },
  { file: 'prod-vino.svg', glyph: '🍷', accent: '#8f0f1f' },
  { file: 'prod-burger.svg', glyph: '🍔', accent: '#f97316' },
  { file: 'prod-papas.svg', glyph: '🍟', accent: '#c9a227' },
  { file: 'prod-tabla.svg', glyph: '🧀', accent: '#b45309' },
  { file: 'prod-pizza.svg', glyph: '🍕', accent: '#cf2a3c' },
  { file: 'prod-refresco.svg', glyph: '🥤', accent: '#0ea5a5' },
  { file: 'prod-postre.svg', glyph: '🍰', accent: '#e15f6c' },
];

async function main() {
  await mkdir(OUT, { recursive: true });
  let i = 1;
  for (const p of POSTERS) {
    await writeFile(path.join(OUT, p.file), poster({ ...p, seed: i++ * 977 }));
  }
  for (const g of GALLERY) {
    await writeFile(path.join(OUT, g.file), ambient({ ...g, seed: i++ * 613 }));
  }
  await writeFile(path.join(OUT, HERO.file), ambient({ ...HERO, seed: 4242, label: '' }));
  await writeFile(path.join(OUT, ABOUT.file), ambient({ ...ABOUT, seed: 8181, label: 'Est. 2024' }));
  for (const p of PRODUCTS) {
    await writeFile(path.join(OUT, p.file), product({ ...p, seed: i++ * 331 }));
  }
  console.log(`Arte de demo generado en ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
