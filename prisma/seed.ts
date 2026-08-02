/**
 * Seed de BARZUO.
 *
 * - Siempre crea/actualiza el usuario administrador a partir de las variables
 *   SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.
 * - Si SEED_DEMO_DATA !== 'false' carga además contenido de ejemplo (cartelera,
 *   carta, galería y textos del sitio) para que la web no arranque vacía.
 *
 * Es idempotente: se puede volver a ejecutar sin duplicar información.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const hash = (plain: string) => bcrypt.hash(plain, 12);

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'Barzuo2024!';

async function seedAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@barzuo.uy').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!password) {
    console.warn(
      '⚠  SEED_ADMIN_PASSWORD no está definida: se omite la creación del administrador.',
    );
    return;
  }

  const passwordHash = await hash(password);
  await prisma.user.upsert({
    where: { email },
    create: { email, name: 'Administrador', role: 'ADMIN', passwordHash, active: true },
    update: { role: 'ADMIN', active: true, passwordHash },
  });
  console.log(`✓ Administrador listo: ${email}`);
}

async function seedEditor() {
  const passwordHash = await hash(DEMO_PASSWORD);
  await prisma.user.upsert({
    where: { email: 'editor@barzuo.uy' },
    create: {
      email: 'editor@barzuo.uy',
      name: 'Valentina Rocha',
      role: 'EDITOR',
      passwordHash,
      active: true,
    },
    update: { name: 'Valentina Rocha', role: 'EDITOR' },
  });
  console.log('✓ Usuario editor de demostración');
}

interface DemoProduct {
  name: string;
  price: number;
  description?: string;
  image?: string;
  featured?: boolean;
}

interface DemoCategory {
  name: string;
  slug: string;
  icon: string;
  description: string;
  products: DemoProduct[];
}

const MENU: DemoCategory[] = [
  {
    name: 'Cervezas',
    slug: 'cervezas',
    icon: '🍺',
    description: 'Tiradas y en botella, siempre bien frías.',
    products: [
      { name: 'Pilsen 1L', price: 320, description: 'Clásica uruguaya, litro helado.', image: '/demo/prod-cerveza.svg', featured: true },
      { name: 'Patricia Rubia', price: 260, description: 'Lager suave, botella 960 ml.', image: '/demo/prod-cerveza.svg' },
      { name: 'IPA Artesanal', price: 340, description: 'Amarga y aromática, de barril.', image: '/demo/prod-cerveza.svg', featured: true },
      { name: 'Stout de la casa', price: 350, description: 'Negra, notas de café y cacao.', image: '/demo/prod-cerveza.svg' },
      { name: 'Chopp 500 ml', price: 220, description: 'Tirada del día.', image: '/demo/prod-cerveza.svg' },
    ],
  },
  {
    name: 'Cócteles',
    slug: 'cocteles',
    icon: '🍸',
    description: 'Coctelería de autor y clásicos bien ejecutados.',
    products: [
      { name: 'Negroni BARZUO', price: 480, description: 'Gin, vermut rojo, bitter y naranja quemada.', image: '/demo/prod-coctel.svg', featured: true },
      { name: 'Old Fashioned', price: 520, description: 'Bourbon, angostura y azúcar moreno.', image: '/demo/prod-coctel.svg' },
      { name: 'Gin Tonic de autor', price: 460, description: 'Gin premium, tónica artesanal y botánicos.', image: '/demo/prod-coctel.svg', featured: true },
      { name: 'Caipiriña', price: 400, description: 'Cachaça, lima y azúcar.', image: '/demo/prod-coctel.svg' },
      { name: 'Margarita', price: 440, description: 'Tequila, triple sec y lima.', image: '/demo/prod-coctel.svg' },
      { name: 'Mojito', price: 420, description: 'Ron blanco, menta fresca y lima.', image: '/demo/prod-coctel.svg' },
      { name: 'Espresso Martini', price: 520, description: 'Vodka, licor de café y espresso.', image: '/demo/prod-coctel.svg' },
    ],
  },
  {
    name: 'Destilados',
    slug: 'destilados',
    icon: '🥃',
    description: 'Etiquetas seleccionadas, servidas como corresponde.',
    products: [
      { name: 'Whisky 12 años', price: 620, description: 'Single malt, servido con hielo grande.', image: '/demo/prod-whisky.svg' },
      { name: 'Gin premium', price: 480, description: 'Medida doble con hielo y cítricos.', image: '/demo/prod-whisky.svg' },
      { name: 'Ron añejo', price: 460, description: 'Siete años, notas de vainilla.', image: '/demo/prod-whisky.svg' },
      { name: 'Tequila reposado', price: 500, description: 'Servido con sal y lima.', image: '/demo/prod-whisky.svg' },
      { name: 'Copa de vino tinto', price: 320, description: 'Tannat de la casa.', image: '/demo/prod-vino.svg' },
    ],
  },
  {
    name: 'Bebidas',
    slug: 'bebidas',
    icon: '🥤',
    description: 'Sin alcohol, para acompañar la noche.',
    products: [
      { name: 'Refresco línea Coca-Cola', price: 160, description: 'Botella 500 ml.', image: '/demo/prod-refresco.svg' },
      { name: 'Agua mineral', price: 130, description: 'Con o sin gas.', image: '/demo/prod-refresco.svg' },
      { name: 'Limonada de la casa', price: 220, description: 'Menta y jengibre.', image: '/demo/prod-refresco.svg', featured: true },
      { name: 'Café espresso', price: 140, description: 'Blend de tueste medio.', image: '/demo/prod-refresco.svg' },
    ],
  },
  {
    name: 'Comida',
    slug: 'comida',
    icon: '🍔',
    description: 'Cocina de bar, generosa y sin vueltas.',
    products: [
      { name: 'Hamburguesa BARZUO', price: 590, description: 'Doble medallón, cheddar, panceta y salsa de la casa.', image: '/demo/prod-burger.svg', featured: true },
      { name: 'Hamburguesa veggie', price: 540, description: 'Medallón de garbanzo y remolacha.', image: '/demo/prod-burger.svg' },
      { name: 'Papas bravas', price: 340, description: 'Con alioli y salsa picante.', image: '/demo/prod-papas.svg' },
      { name: 'Papas con cheddar y panceta', price: 420, description: 'Para compartir.', image: '/demo/prod-papas.svg', featured: true },
      { name: 'Pizza margarita', price: 560, description: 'Masa madre, mozzarella y albahaca.', image: '/demo/prod-pizza.svg' },
      { name: 'Milanesa al pan', price: 480, description: 'Con lechuga, tomate y mayonesa casera.', image: '/demo/prod-burger.svg' },
      { name: 'Nachos con guacamole', price: 390, description: 'Cheddar fundido y pico de gallo.', image: '/demo/prod-tabla.svg' },
    ],
  },
  {
    name: 'Tablas',
    slug: 'tablas',
    icon: '🧀',
    description: 'Para compartir en la mesa mientras suena la banda.',
    products: [
      { name: 'Tabla BARZUO (2 personas)', price: 890, description: 'Quesos, fiambres, aceitunas y panes.', image: '/demo/prod-tabla.svg', featured: true },
      { name: 'Tabla grande (4 personas)', price: 1450, description: 'Selección ampliada con conservas.', image: '/demo/prod-tabla.svg' },
      { name: 'Tabla de quesos', price: 780, description: 'Cinco variedades con dulces.', image: '/demo/prod-tabla.svg' },
    ],
  },
  {
    name: 'Postres',
    slug: 'postres',
    icon: '🍰',
    description: 'El cierre dulce de la noche.',
    products: [
      { name: 'Volcán de chocolate', price: 330, description: 'Con helado de crema.', image: '/demo/prod-postre.svg', featured: true },
      { name: 'Flan casero', price: 260, description: 'Con dulce de leche y crema.', image: '/demo/prod-postre.svg' },
      { name: 'Cheesecake de frutos rojos', price: 310, description: 'Base de galleta y coulis.', image: '/demo/prod-postre.svg' },
    ],
  },
];

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function seedMenu() {
  let catPos = 0;
  let productCount = 0;

  for (const cat of MENU) {
    const category = await prisma.menuCategory.upsert({
      where: { slug: cat.slug },
      create: {
        name: cat.name,
        slug: cat.slug,
        icon: cat.icon,
        description: cat.description,
        position: catPos,
      },
      update: { name: cat.name, icon: cat.icon, position: catPos },
    });
    catPos += 1;

    let pos = 0;
    for (const p of cat.products) {
      const slug = `${cat.slug}-${slugify(p.name)}`;
      await prisma.menuProduct.upsert({
        where: { slug },
        create: {
          slug,
          name: p.name,
          description: p.description ?? null,
          price: p.price,
          imageUrl: p.image ?? null,
          categoryId: category.id,
          featured: p.featured ?? false,
          position: pos,
        },
        update: {
          name: p.name,
          price: p.price,
          categoryId: category.id,
          featured: p.featured ?? false,
          position: pos,
        },
      });
      pos += 1;
      productCount += 1;
    }
  }
  console.log(`✓ Carta: ${MENU.length} categorías, ${productCount} productos`);
}

const EVENT_CATEGORIES = [
  { name: 'Tributo', slug: 'tributo', color: '#b31226', position: 0 },
  { name: 'En vivo', slug: 'en-vivo', color: '#c9a227', position: 1 },
  { name: 'DJ Set', slug: 'dj-set', color: '#7c3aed', position: 2 },
  { name: 'Stand Up', slug: 'stand-up', color: '#0ea5a5', position: 3 },
  { name: 'Karaoke', slug: 'karaoke', color: '#f97316', position: 4 },
];

/** Próximo día de la semana pedido (0=domingo) a una hora dada. */
function nextWeekday(weekday: number, hour: number, weeksAhead = 0): Date {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  const diff = (weekday - d.getDay() + 7) % 7 || 7;
  d.setDate(d.getDate() + diff + weeksAhead * 7);
  return d;
}

async function seedEvents() {
  for (const c of EVENT_CATEGORIES) {
    await prisma.eventCategory.upsert({
      where: { slug: c.slug },
      create: c,
      update: { name: c.name, color: c.color, position: c.position },
    });
  }
  const cats = Object.fromEntries(
    (await prisma.eventCategory.findMany()).map((c) => [c.slug, c.id]),
  );

  const events = [
    {
      slug: 'zona-de-promesas-tributo-soda-stereo',
      title: 'Zona de Promesas',
      subtitle: 'Tributo a Soda Stereo',
      artist: 'La Ciudad de la Furia',
      category: 'tributo',
      image: '/demo/evento-soda.svg',
      startsAt: nextWeekday(5, 22),
      doorsHour: 21,
      cover: 450,
      featured: true,
      description:
        'La banda recorre los himnos de Soda Stereo en un show de dos horas: de "Persiana Americana" a "De Música Ligera", con puesta de luces y sonido en vivo. Una noche para cantar todo, de principio a fin.',
      extra: 'Reservá tu mesa por WhatsApp. Cover en puerta con consumición mínima.',
    },
    {
      slug: 'killer-queen-tributo-queen',
      title: 'Killer Queen',
      subtitle: 'Tributo a Queen',
      artist: 'Killer Queen UY',
      category: 'tributo',
      image: '/demo/evento-queen.svg',
      startsAt: nextWeekday(6, 22),
      doorsHour: 21,
      cover: 550,
      featured: true,
      description:
        'Todo el repertorio de la banda de Freddie Mercury, con seis músicos en escena, coros en vivo y una producción visual pensada para el escenario de BARZUO.',
      extra: 'Show único. Se recomienda llegar temprano.',
    },
    {
      slug: 'ritual-tributo-los-redondos',
      title: 'Ritual',
      subtitle: 'Tributo a Patricio Rey y sus Redonditos de Ricota',
      artist: 'Ritual',
      category: 'tributo',
      image: '/demo/evento-redondos.svg',
      startsAt: nextWeekday(6, 23, 1),
      doorsHour: 22,
      cover: 500,
      featured: true,
      description:
        'Ricoteros de ley: dos horas de clásicos con la potencia de una banda completa y el público como protagonista.',
      extra: null,
    },
    {
      slug: 'karaoke-night',
      title: 'Karaoke Night',
      subtitle: 'Micrófono abierto',
      artist: null,
      category: 'karaoke',
      image: '/demo/evento-karaoke.svg',
      startsAt: nextWeekday(3, 21),
      doorsHour: 20,
      cover: 0,
      featured: false,
      description:
        'Todos los miércoles el escenario es tuyo. Catálogo con más de 5.000 canciones, promo de chopps y premio a la mejor performance de la noche.',
      extra: 'Entrada libre. Anotate en la barra al llegar.',
    },
    {
      slug: 'risa-negra-stand-up',
      title: 'Risa Negra',
      subtitle: 'Noche de stand up',
      artist: 'Comediantes invitados',
      category: 'stand-up',
      image: '/demo/evento-standup.svg',
      startsAt: nextWeekday(4, 21),
      doorsHour: 20,
      cover: 350,
      featured: false,
      description:
        'Cuatro comediantes, un escenario y humor sin filtro. Ciclo mensual con artistas de la escena local.',
      extra: 'Apto mayores de 18 años.',
    },
    {
      slug: 'noche-latina-dj-set',
      title: 'Noche Latina',
      subtitle: 'DJ set hasta el cierre',
      artist: 'DJ Kaláa',
      category: 'dj-set',
      image: '/demo/evento-cumbia.svg',
      startsAt: nextWeekday(5, 0, 1),
      doorsHour: 23,
      cover: 300,
      featured: false,
      description:
        'Cumbia, reggaetón y latin house sin pausa. La pista de BARZUO abierta hasta que aguante el cuerpo.',
      extra: null,
    },
    {
      slug: 'rock-nacional-en-vivo',
      title: 'Rock Nacional',
      subtitle: 'Bandas invitadas en vivo',
      artist: 'Line-up rotativo',
      category: 'en-vivo',
      image: '/demo/evento-rock.svg',
      startsAt: nextWeekday(6, 21, 2),
      doorsHour: 20,
      cover: 400,
      featured: false,
      description:
        'Tres bandas uruguayas comparten escenario en una noche dedicada al rock hecho acá.',
      extra: null,
    },
    {
      slug: 'blue-room-jazz-blues',
      title: 'Blue Room',
      subtitle: 'Jazz & Blues',
      artist: 'Quinteto Blue Room',
      category: 'en-vivo',
      image: '/demo/evento-jazz.svg',
      startsAt: nextWeekday(0, 20, 1),
      doorsHour: 19,
      cover: 380,
      featured: false,
      description:
        'Domingo de standards, improvisación y coctelería clásica. Formato íntimo, mesas con reserva previa.',
      extra: 'Cupos limitados.',
    },
  ];

  for (const e of events) {
    const doorsAt = new Date(e.startsAt);
    doorsAt.setHours(e.doorsHour, 0, 0, 0);

    await prisma.event.upsert({
      where: { slug: e.slug },
      create: {
        slug: e.slug,
        title: e.title,
        subtitle: e.subtitle,
        artist: e.artist,
        description: e.description,
        extraInfo: e.extra,
        imageUrl: e.image,
        posterUrl: e.image,
        startsAt: e.startsAt,
        doorsAt,
        coverPrice: e.cover,
        status: 'PUBLISHED',
        featured: e.featured,
        categoryId: cats[e.category],
      },
      update: {
        title: e.title,
        startsAt: e.startsAt,
        doorsAt,
        status: 'PUBLISHED',
        featured: e.featured,
        categoryId: cats[e.category],
      },
    });
  }

  // Un evento pasado, para que el archivo de la cartelera no quede vacío.
  const past = new Date();
  past.setDate(past.getDate() - 12);
  past.setHours(22, 0, 0, 0);
  await prisma.event.upsert({
    where: { slug: 'aniversario-barzuo' },
    create: {
      slug: 'aniversario-barzuo',
      title: 'Aniversario BARZUO',
      subtitle: 'La noche que empezó todo',
      description: 'Celebramos un año más con banda en vivo, DJ y sorpresas hasta el amanecer.',
      imageUrl: '/demo/evento-rock.svg',
      startsAt: past,
      status: 'PUBLISHED',
      categoryId: cats['en-vivo'],
    },
    update: {},
  });

  console.log(`✓ Cartelera: ${events.length + 1} eventos`);
}

async function seedGallery() {
  const images = [
    { url: '/demo/galeria-1.svg', caption: 'Tributos con banda completa' },
    { url: '/demo/galeria-2.svg', caption: 'Coctelería de autor en la barra' },
    { url: '/demo/galeria-3.svg', caption: 'El escenario de BARZUO' },
    { url: '/demo/galeria-4.svg', caption: 'Noches de rock' },
    { url: '/demo/galeria-5.svg', caption: 'Luces, humo y volumen' },
    { url: '/demo/galeria-6.svg', caption: 'El público, siempre protagonista' },
  ];

  const existing = await prisma.galleryImage.count();
  if (existing === 0) {
    await prisma.galleryImage.createMany({
      data: images.map((img, i) => ({ ...img, position: i })),
    });
  }
  console.log(`✓ Galería: ${images.length} imágenes`);
}

async function seedSettings() {
  const settings: Record<string, string> = {
    'site.address': 'Av. Presidente José Batlle Y Ordóñez 3714',
    'site.city': 'Montevideo, Uruguay',
    'site.phone': '+598 99 000 000',
    'site.email': 'hola@barzuo.uy',
    'site.instagram': 'https://instagram.com/barzuo',
    'site.facebook': 'https://facebook.com/barzuo',
    'site.whatsapp': 'https://wa.me/59899000000',
    'site.tagline': 'Restobar · Tributos y música en vivo',
    'site.about':
      'Abrimos en 2024 en Batlle y Ordóñez, con un escenario en el fondo y la cocina abierta hasta tarde. Acá la banda no es música funcional: es el motivo por el que se sale.',
    'site.hours.week': 'Miércoles a jueves · 19:00 – 02:00',
    'site.hours.weekend': 'Viernes y sábados · 19:00 – 05:00',
    'site.hours.sunday': 'Domingos · 19:00 – 01:00',
    'site.maps.lat': '-34.8756',
    'site.maps.lng': '-56.1512',
    'site.hero.image': '/demo/hero.svg',
  };

  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({ where: { key }, create: { key, value }, update: {} });
  }
  console.log('✓ Configuración del sitio');
}

async function main() {
  console.log('\n▲ Seed de BARZUO\n');
  await seedAdmin();

  if (process.env.SEED_DEMO_DATA === 'false') {
    console.log('· SEED_DEMO_DATA=false → sin contenido de demostración');
    return;
  }

  await seedEditor();
  await seedMenu();
  await seedEvents();
  await seedGallery();
  await seedSettings();

  console.log('\nUsuario editor de demostración (cambiar antes de producción):');
  console.table([{ Rol: 'EDITOR', Email: 'editor@barzuo.uy', Password: DEMO_PASSWORD }]);
  console.log('');
}

main()
  .catch((e) => {
    console.error('El seed falló:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
