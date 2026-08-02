/**
 * Genera el arte de marcador de posición (afiches, galería y productos) como
 * SVG autocontenidos. Evita depender de servicios de imágenes externos: el sitio
 * se ve completo apenas se despliega, sin llamadas a terceros.
 *
 * Criterio visual: casi monocromo, oscuro y con grano. Nada de degradados
 * multicolor, que delatan de inmediato una imagen generada. La idea es que
 * parezcan fotos subexpuestas de un local a oscuras, y que se noten como lo que
 * son: material provisorio hasta que el bar cargue sus fotos y flyers reales.
 *
 *   node scripts/generate-demo-art.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'public', 'demo');

/** Grano de película: rompe la limpieza sintética de los degradados. */
const grain = (id, freq = 0.85) => `
  <filter id="${id}">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="4" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>`;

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

function esc(str) {
  return String(str).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c],
  );
}

/** Siluetas de público a contraluz, en la base de la imagen. */
function crowd(w, h, rand, baseline = 0.86) {
  const heads = [];
  for (let x = -30; x < w + 30; x += 24 + rand() * 26) {
    const hy = h * baseline + rand() * 26;
    const r = 11 + rand() * 7;
    heads.push(
      `<circle cx="${x.toFixed(0)}" cy="${hy.toFixed(0)}" r="${r.toFixed(0)}" fill="#000"/>` +
        `<rect x="${(x - r * 1.5).toFixed(0)}" y="${(hy + r * 0.7).toFixed(0)}" width="${(r * 3).toFixed(0)}" height="${(h - hy).toFixed(0)}" rx="${(r * 0.8).toFixed(0)}" fill="#000"/>`,
    );
  }
  return `<g opacity="0.92">${heads.join('')}</g>`;
}

/**
 * Afiche vertical de evento.
 *
 * Fondo casi negro, un único halo cálido detrás del texto y tipografía grande:
 * la referencia son los flyers impresos a una tinta, no el render colorido.
 */
function poster({ title, sub, date, accent, seed }) {
  const w = 900;
  const h = 1200;
  const rand = mulberry(seed);

  // El cuerpo se ajusta al largo del título para que nunca toque el marco.
  const AVG_GLYPH = 0.66;
  const maxWidth = w - 200;
  const words = title.split(' ');
  const lines = words.length > 2 ? [words.slice(0, -1).join(' '), words.at(-1)] : [title];
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min(104, Math.floor(maxWidth / (longest * AVG_GLYPH)));
  const titleY = h * 0.6 - (lines.length - 1) * size * 0.5;

  // Dos conos de luz desde arriba, como focos de escenario.
  const beams = [0.34, 0.66]
    .map((cx) => {
      const x = w * cx;
      return `<polygon points="${x - 26},0 ${x + 26},0 ${x + 150},${h * 0.58} ${x - 150},${h * 0.58}"
        fill="url(#beam)" opacity="0.07"/>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0a0a0b"/>
      <stop offset="100%" stop-color="#040405"/>
    </linearGradient>
    <radialGradient id="halo" cx="50%" cy="34%" r="46%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f4f1ec" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#f4f1ec" stop-opacity="0"/>
    </linearGradient>
    ${grain('g')}
  </defs>

  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  ${beams}
  <ellipse cx="${w / 2}" cy="${h * 0.34}" rx="${w * 0.46}" ry="${h * 0.24}" fill="url(#halo)"/>
  ${crowd(w, h, rand, 0.9)}
  <rect width="${w}" height="${h}" filter="url(#g)" opacity="0.22"/>
  <rect x="44" y="44" width="${w - 88}" height="${h - 88}" fill="none" stroke="#f4f1ec" stroke-opacity="0.14"/>

  ${lines
    .map(
      (line, i) =>
        `<text x="${w / 2}" y="${titleY + i * size * 1.02}" text-anchor="middle" font-family="Georgia,'Times New Roman',serif"
      font-size="${size}" font-weight="700" fill="#f4f1ec" letter-spacing="1">${esc(line)}</text>`,
    )
    .join('\n  ')}

  <text x="${w / 2}" y="${titleY + (lines.length - 1) * size * 1.02 + 54}" text-anchor="middle"
    font-family="Helvetica,Arial,sans-serif" font-size="25" fill="${accent}" letter-spacing="7">${esc(sub.toUpperCase())}</text>
  <line x1="${w * 0.34}" y1="${h * 0.755}" x2="${w * 0.66}" y2="${h * 0.755}" stroke="#f4f1ec" stroke-opacity="0.25"/>
  <text x="${w / 2}" y="${h * 0.815}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif"
    font-size="28" fill="#f4f1ec" fill-opacity="0.8" letter-spacing="5">${esc(date.toUpperCase())}</text>
  <text x="${w / 2}" y="${h * 0.945}" text-anchor="middle" font-family="Georgia,serif"
    font-size="30" fill="#b31226" letter-spacing="12" font-weight="700">BARZUO</text>
</svg>`;
}

/** Imagen apaisada para galería y secciones: sala a oscuras a contraluz. */
function ambient({ accent, seed, label }) {
  const w = 1200;
  const h = 800;
  const rand = mulberry(seed);

  // Haces de luz desde el techo hacia el escenario. Cantidad, posición y
  // apertura varían por semilla para que las fotos no se repitan entre sí.
  const beamCount = 3 + Math.floor(rand() * 4);
  const beams = Array.from({ length: beamCount }, (_, i) => {
    const x = (w / (beamCount + 1)) * (i + 1) + (rand() - 0.5) * 140;
    const spread = 70 + rand() * 130;
    const reach = h * (0.6 + rand() * 0.28);
    return `<polygon points="${x - 14},0 ${x + 14},0 ${x + spread},${reach} ${x - spread},${reach}"
      fill="url(#beam)" opacity="${(0.04 + rand() * 0.07).toFixed(3)}"/>`;
  }).join('');

  // Centro del escenario y altura del público, también variables.
  const stageX = 0.32 + rand() * 0.36;
  const baseline = 0.68 + rand() * 0.12;

  // Partículas de humo iluminado
  const motes = Array.from({ length: 40 }, () => {
    const x = rand() * w;
    const y = rand() * h * 0.75;
    const r = 0.8 + rand() * 1.8;
    return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#f4f1ec" opacity="${(0.05 + rand() * 0.16).toFixed(2)}"/>`;
  }).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0b0b0d"/>
      <stop offset="100%" stop-color="#050506"/>
    </linearGradient>
    <radialGradient id="stage" cx="${(stageX * 100).toFixed(0)}%" cy="62%" r="48%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f4f1ec" stop-opacity="0.95"/>
      <stop offset="100%" stop-color="#f4f1ec" stop-opacity="0"/>
    </linearGradient>
    ${grain('g', 0.9)}
  </defs>

  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <ellipse cx="${w * stageX}" cy="${h * 0.62}" rx="${w * 0.4}" ry="${h * 0.3}" fill="url(#stage)"/>
  ${beams}
  ${motes}
  ${crowd(w, h, rand, baseline)}
  <rect width="${w}" height="${h}" filter="url(#g)" opacity="0.26"/>
  ${
    label
      ? `<text x="56" y="${h - 48}" font-family="Helvetica,Arial,sans-serif" font-size="24"
      fill="#f4f1ec" fill-opacity="0.4" letter-spacing="8">${esc(label.toUpperCase())}</text>`
      : ''
  }
</svg>`;
}

/** Ficha cuadrada de producto: fondo oscuro, un foco y el ícono. */
function product({ glyph, seed }) {
  const s = 600;
  const rand = mulberry(seed);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="70%">
      <stop offset="0%" stop-color="#16161a"/>
      <stop offset="100%" stop-color="#08080a"/>
    </radialGradient>
    ${grain('g')}
  </defs>
  <rect width="${s}" height="${s}" fill="url(#bg)"/>
  <ellipse cx="${s / 2}" cy="${s * 0.74}" rx="${s * 0.22}" ry="${s * 0.045}" fill="#000" opacity="0.55"/>
  <text x="${s / 2}" y="${s * 0.62}" text-anchor="middle" font-size="${s * 0.34}">${glyph}</text>
  <rect width="${s}" height="${s}" filter="url(#g)" opacity="${(0.14 + rand() * 0.05).toFixed(2)}"/>
</svg>`;
}

/* -------------------------------------------------------------------------- */

export const POSTERS = [
  { file: 'evento-soda.svg', title: 'ZONA DE PROMESAS', sub: 'Tributo a Soda Stereo', date: 'Viernes 22:00', accent: '#b31226' },
  { file: 'evento-queen.svg', title: 'KILLER QUEEN', sub: 'Tributo a Queen', date: 'Sábado 22:30', accent: '#c9a227' },
  { file: 'evento-redondos.svg', title: 'RITUAL', sub: 'Tributo a Los Redondos', date: 'Sábado 23:00', accent: '#8f0f1f' },
  { file: 'evento-karaoke.svg', title: 'KARAOKE NIGHT', sub: 'Micrófono abierto', date: 'Miércoles 21:00', accent: '#b31226' },
  { file: 'evento-standup.svg', title: 'RISA NEGRA', sub: 'Stand up', date: 'Jueves 21:30', accent: '#c9a227' },
  { file: 'evento-cumbia.svg', title: 'NOCHE LATINA', sub: 'DJ set en vivo', date: 'Viernes 00:00', accent: '#b31226' },
  { file: 'evento-rock.svg', title: 'ROCK NACIONAL', sub: 'Bandas invitadas', date: 'Sábado 21:00', accent: '#8f0f1f' },
  { file: 'evento-jazz.svg', title: 'BLUE ROOM', sub: 'Jazz & Blues', date: 'Domingo 20:00', accent: '#c9a227' },
];

export const GALLERY = [
  { file: 'galeria-1.svg', accent: '#b31226', label: 'En vivo' },
  { file: 'galeria-2.svg', accent: '#c9a227', label: 'La barra' },
  { file: 'galeria-3.svg', accent: '#8f0f1f', label: 'Escenario' },
  { file: 'galeria-4.svg', accent: '#b31226', label: 'Tributos' },
  { file: 'galeria-5.svg', accent: '#c9a227', label: 'Noches' },
  { file: 'galeria-6.svg', accent: '#8f0f1f', label: 'Público' },
];

export const HERO = { file: 'hero.svg', accent: '#b31226' };
export const ABOUT = { file: 'about.svg', accent: '#8f0f1f' };

export const PRODUCTS = [
  { file: 'prod-cerveza.svg', glyph: '🍺' },
  { file: 'prod-coctel.svg', glyph: '🍸' },
  { file: 'prod-whisky.svg', glyph: '🥃' },
  { file: 'prod-vino.svg', glyph: '🍷' },
  { file: 'prod-burger.svg', glyph: '🍔' },
  { file: 'prod-papas.svg', glyph: '🍟' },
  { file: 'prod-tabla.svg', glyph: '🧀' },
  { file: 'prod-pizza.svg', glyph: '🍕' },
  { file: 'prod-refresco.svg', glyph: '🥤' },
  { file: 'prod-postre.svg', glyph: '🍰' },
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
  console.log(`Arte de marcador de posición generado en ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
