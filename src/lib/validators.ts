import { z } from 'zod';

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v === '' ? null : (v ?? null)));

export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'El slug sólo admite minúsculas, números y guiones');

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 120);
}

// --- Auth ------------------------------------------------------------------

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email inválido'),
  password: z.string().min(1, 'Ingresá tu contraseña').max(200),
});

export const passwordSchema = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .max(200)
  .regex(/[a-zA-Z]/, 'Debe incluir al menos una letra')
  .regex(/[0-9]/, 'Debe incluir al menos un número');

// --- Usuarios --------------------------------------------------------------

export const roleSchema = z.enum(['ADMIN', 'MANAGER', 'WAITER', 'KITCHEN', 'BAR']);

export const userCreateSchema = z.object({
  name: trimmed(120).min(2, 'Nombre demasiado corto'),
  email: z.string().trim().toLowerCase().email('Email inválido'),
  password: passwordSchema,
  role: roleSchema,
  active: z.boolean().default(true),
});

export const userUpdateSchema = z.object({
  name: trimmed(120).min(2).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  password: passwordSchema.optional(),
  role: roleSchema.optional(),
  active: z.boolean().optional(),
});

// --- Eventos ---------------------------------------------------------------

export const eventStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'CANCELLED', 'SOLD_OUT']);

export const eventSchema = z.object({
  title: trimmed(160).min(2, 'El título es obligatorio'),
  slug: slugSchema.optional(),
  subtitle: optionalText(200),
  description: optionalText(6000),
  extraInfo: optionalText(4000),
  artist: optionalText(160),
  imageUrl: optionalText(600),
  posterUrl: optionalText(600),
  startsAt: z.coerce.date({ required_error: 'La fecha de inicio es obligatoria' }),
  endsAt: z.coerce.date().optional().nullable(),
  doorsAt: z.coerce.date().optional().nullable(),
  coverPrice: z.coerce.number().min(0).max(999999).optional().nullable(),
  ticketUrl: optionalText(600),
  capacity: z.coerce.number().int().min(0).max(100000).optional().nullable(),
  status: eventStatusSchema.default('DRAFT'),
  featured: z.boolean().default(false),
  categoryId: optionalText(40),
});

export const eventUpdateSchema = eventSchema.partial();

export const eventCategorySchema = z.object({
  name: trimmed(80).min(2),
  slug: slugSchema.optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Color hexadecimal inválido')
    .default('#b31226'),
  position: z.coerce.number().int().min(0).default(0),
  active: z.boolean().default(true),
});

// --- Menú ------------------------------------------------------------------

export const stationSchema = z.enum(['KITCHEN', 'BAR']);

export const menuCategorySchema = z.object({
  name: trimmed(80).min(2, 'El nombre es obligatorio'),
  slug: slugSchema.optional(),
  description: optionalText(400),
  station: stationSchema.default('BAR'),
  icon: optionalText(40),
  imageUrl: optionalText(600),
  position: z.coerce.number().int().min(0).default(0),
  active: z.boolean().default(true),
});

export const menuCategoryUpdateSchema = menuCategorySchema.partial();

export const menuProductSchema = z.object({
  name: trimmed(140).min(2, 'El nombre es obligatorio'),
  slug: slugSchema.optional(),
  description: optionalText(1200),
  price: z.coerce.number().min(0, 'El precio no puede ser negativo').max(9999999),
  imageUrl: optionalText(600),
  categoryId: z.string().min(1, 'Elegí una categoría'),
  station: stationSchema.optional().nullable(),
  available: z.boolean().default(true),
  featured: z.boolean().default(false),
  publicVisible: z.boolean().default(true),
  position: z.coerce.number().int().min(0).default(0),
  prepMinutes: z.coerce.number().int().min(0).max(600).optional().nullable(),
  allergens: optionalText(300),
});

export const menuProductUpdateSchema = menuProductSchema.partial();

export const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, 'Nada para reordenar'),
});

// --- Mesas -----------------------------------------------------------------

export const tableStatusSchema = z.enum([
  'AVAILABLE',
  'OCCUPIED',
  'BILL_REQUESTED',
  'RESERVED',
  'DISABLED',
]);

export const tableSchema = z.object({
  label: trimmed(40).min(1, 'El número/nombre es obligatorio'),
  capacity: z.coerce.number().int().min(1).max(50).default(4),
  zoneId: optionalText(40),
  active: z.boolean().default(true),
  posX: z.coerce.number().int().min(0).max(40).default(0),
  posY: z.coerce.number().int().min(0).max(40).default(0),
});

export const tableUpdateSchema = tableSchema.partial().extend({
  status: tableStatusSchema.optional(),
});

export const zoneSchema = z.object({
  name: trimmed(60).min(1),
  position: z.coerce.number().int().min(0).default(0),
  active: z.boolean().default(true),
});

// --- Pedidos ---------------------------------------------------------------

export const orderCreateSchema = z.object({
  tableId: z.string().min(1, 'Elegí una mesa'),
  guests: z.coerce.number().int().min(1).max(60).default(2),
  label: optionalText(60),
  notes: optionalText(500),
});

export const orderItemInputSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
  note: optionalText(240),
});

export const addItemsSchema = z.object({
  items: z.array(orderItemInputSchema).min(1, 'Agregá al menos un producto'),
});

export const updateItemSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(99).optional(),
  note: optionalText(240),
});

export const closeOrderSchema = z.object({
  paymentMethod: z.enum(['CASH', 'CARD', 'TRANSFER', 'OTHER', 'MIXED']),
  discount: z.coerce.number().min(0).max(9999999).default(0),
  tip: z.coerce.number().min(0).max(9999999).default(0),
});

export const moveItemsSchema = z.object({
  itemIds: z.array(z.string().min(1)).min(1, 'Elegí al menos un producto'),
  /** Cuenta destino existente… */
  targetOrderId: z.string().min(1).optional(),
  /** …o mesa destino, creando una cuenta nueva */
  targetTableId: z.string().min(1).optional(),
  targetLabel: optionalText(60),
});

export const orderUpdateSchema = z.object({
  guests: z.coerce.number().int().min(1).max(60).optional(),
  notes: optionalText(500),
  label: optionalText(60),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'READY', 'BILL_REQUESTED']).optional(),
});

// --- Comandas (KDS) --------------------------------------------------------

export const ticketStatusSchema = z.enum(['NEW', 'PREPARING', 'READY', 'DELIVERED', 'CANCELLED']);

export const ticketUpdateSchema = z.object({
  status: ticketStatusSchema.optional(),
  priority: z.boolean().optional(),
});

export const itemStatusSchema = z.enum([
  'DRAFT',
  'SENT',
  'PREPARING',
  'READY',
  'DELIVERED',
  'CANCELLED',
]);

// --- Galería y settings ----------------------------------------------------

export const galleryImageSchema = z.object({
  url: trimmed(600).min(1, 'La imagen es obligatoria'),
  caption: optionalText(200),
  position: z.coerce.number().int().min(0).default(0),
  active: z.boolean().default(true),
});

export const settingsSchema = z.record(z.string().max(80), z.string().max(4000));
