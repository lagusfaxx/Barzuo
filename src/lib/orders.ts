import 'server-only';
import {
  Prisma,
  type OrderStatus,
  type PrismaClient,
  type Station,
  type TicketStatus,
} from '@prisma/client';
import { prisma } from './db';
import { ApiError, badRequest, conflict, notFound } from './api';

type Tx = Prisma.TransactionClient | PrismaClient;

const D = (n: number | string) => new Prisma.Decimal(n);

/**
 * Ítems que ya salieron a una estación. Un ítem enviado no se puede borrar sin
 * dejar rastro: se cancela y queda registrado en el historial.
 */
const SENT_ITEM_STATUSES = ['SENT', 'PREPARING', 'READY', 'DELIVERED'] as const;

export const ORDER_INCLUDE = {
  table: { select: { id: true, label: true, zoneId: true, capacity: true } },
  waiter: { select: { id: true, name: true } },
  items: {
    orderBy: [{ createdAt: 'asc' as const }],
    include: { product: { select: { id: true, name: true, imageUrl: true } } },
  },
  tickets: { orderBy: [{ createdAt: 'asc' as const }] },
} satisfies Prisma.OrderInclude;

export type OrderWithDetails = Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;

/** Código secuencial legible por día: #0142 */
export async function nextOrderCode(tx: Tx): Promise<string> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const count = await tx.order.count({ where: { createdAt: { gte: startOfDay } } });
  return `${(count + 1).toString().padStart(4, '0')}`;
}

export async function nextTicketCode(tx: Tx, station: Station): Promise<string> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const count = await tx.ticket.count({ where: { station, createdAt: { gte: startOfDay } } });
  const prefix = station === 'KITCHEN' ? 'C' : 'B';
  return `${prefix}-${(count + 1).toString().padStart(3, '0')}`;
}

/** El producto puede sobreescribir la estación; si no, hereda la de su categoría. */
export function resolveStation(product: {
  station: Station | null;
  category: { station: Station };
}): Station {
  return product.station ?? product.category.station;
}

export async function logOrderEvent(
  tx: Tx,
  orderId: string,
  userId: string | null,
  type: string,
  message: string,
  meta?: Prisma.InputJsonValue,
) {
  await tx.orderEvent.create({
    data: { orderId, userId, type, message, meta: meta ?? Prisma.JsonNull },
  });
}

/** Recalcula subtotal/total ignorando ítems cancelados. */
export async function recalcOrderTotals(tx: Tx, orderId: string) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });
  if (!order) throw notFound('Cuenta no encontrada');

  const subtotal = order.items
    .filter((i) => i.status !== 'CANCELLED')
    .reduce((acc, i) => acc.plus(D(i.unitPrice.toString()).times(i.quantity)), D(0));

  const total = subtotal.minus(order.discount).plus(order.tip);

  return tx.order.update({
    where: { id: orderId },
    data: { subtotal, total: total.lessThan(0) ? D(0) : total },
  });
}

/**
 * Deriva el estado de la cuenta a partir de sus ítems. Evita que POS, cocina y
 * barra tengan que coordinar el estado a mano.
 */
export async function syncOrderStatus(tx: Tx, orderId: string): Promise<OrderStatus> {
  const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) throw notFound('Cuenta no encontrada');
  if (order.status === 'CLOSED' || order.status === 'CANCELLED') return order.status;

  const live = order.items.filter((i) => i.status !== 'CANCELLED');
  const sent = live.filter((i) => i.status !== 'DRAFT');

  let status: OrderStatus = order.status;
  if (sent.length === 0) {
    status = 'OPEN';
  } else if (sent.every((i) => i.status === 'DELIVERED' || i.status === 'READY')) {
    status = order.status === 'BILL_REQUESTED' ? 'BILL_REQUESTED' : 'READY';
  } else {
    status = 'IN_PROGRESS';
  }

  if (status !== order.status) {
    await tx.order.update({ where: { id: orderId }, data: { status } });
  }
  return status;
}

/** Mantiene el estado visual de la mesa alineado con sus cuentas abiertas. */
export async function syncTableStatus(tx: Tx, tableId: string | null | undefined) {
  if (!tableId) return;
  const table = await tx.table.findUnique({ where: { id: tableId } });
  if (!table || !table.active) return;

  const openOrders = await tx.order.findMany({
    where: { tableId, status: { notIn: ['CLOSED', 'CANCELLED'] } },
    select: { id: true, status: true, waiterId: true },
  });

  if (openOrders.length === 0) {
    await tx.table.update({
      where: { id: tableId },
      data: { status: 'AVAILABLE', waiterId: null },
    });
    return;
  }

  const status = openOrders.some((o) => o.status === 'BILL_REQUESTED')
    ? 'BILL_REQUESTED'
    : 'OCCUPIED';

  await tx.table.update({
    where: { id: tableId },
    data: { status, waiterId: table.waiterId ?? openOrders[0].waiterId },
  });
}

export interface AddItemInput {
  productId: string;
  quantity: number;
  note?: string | null;
}

/** Agrega productos al borrador de una cuenta con snapshot de nombre y precio. */
export async function addItemsToOrder(
  tx: Tx,
  orderId: string,
  inputs: AddItemInput[],
  userId: string,
) {
  const order = await tx.order.findUnique({ where: { id: orderId } });
  if (!order) throw notFound('Cuenta no encontrada');
  if (order.status === 'CLOSED' || order.status === 'CANCELLED') {
    throw conflict('La cuenta está cerrada. Reabrila para modificarla.');
  }

  const products = await tx.menuProduct.findMany({
    where: { id: { in: inputs.map((i) => i.productId) } },
    include: { category: { select: { station: true, active: true } } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  for (const input of inputs) {
    const product = byId.get(input.productId);
    if (!product) throw badRequest(`Producto ${input.productId} inexistente`);
    if (!product.available) throw conflict(`"${product.name}" no está disponible`);

    const note = input.note?.trim() || null;
    const station = resolveStation(product);

    // Si ya hay una línea idéntica en borrador, se acumula la cantidad en vez
    // de duplicar la línea: así trabaja un POS real.
    const existing = await tx.orderItem.findFirst({
      where: {
        orderId,
        productId: product.id,
        status: 'DRAFT',
        note: note ?? null,
      },
    });

    if (existing) {
      await tx.orderItem.update({
        where: { id: existing.id },
        data: { quantity: Math.min(99, existing.quantity + input.quantity) },
      });
    } else {
      await tx.orderItem.create({
        data: {
          orderId,
          productId: product.id,
          nameSnapshot: product.name,
          unitPrice: product.price,
          quantity: input.quantity,
          note,
          station,
          status: 'DRAFT',
        },
      });
    }
  }

  await logOrderEvent(tx, orderId, userId, 'items.added', `Se agregaron ${inputs.length} línea(s) al borrador`);
  await recalcOrderTotals(tx, orderId);
}

export interface SendResult {
  tickets: { id: string; code: string; station: Station }[];
}

/**
 * Envía el borrador a las estaciones: agrupa los ítems por cocina/barra y crea
 * una comanda por estación. Es la operación central del flujo de servicio.
 */
export async function sendOrderToStations(
  tx: Tx,
  orderId: string,
  userId: string,
): Promise<SendResult> {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { items: true, table: true },
  });
  if (!order) throw notFound('Cuenta no encontrada');
  if (order.status === 'CLOSED' || order.status === 'CANCELLED') {
    throw conflict('La cuenta está cerrada');
  }

  const draft = order.items.filter((i) => i.status === 'DRAFT');
  if (draft.length === 0) throw badRequest('No hay productos nuevos para enviar');

  const stations = [...new Set(draft.map((i) => i.station))];
  const tickets: SendResult['tickets'] = [];
  const now = new Date();

  for (const station of stations) {
    const code = await nextTicketCode(tx, station);
    const ticket = await tx.ticket.create({
      data: { code, orderId, station, status: 'NEW' },
    });
    const ids = draft.filter((i) => i.station === station).map((i) => i.id);
    await tx.orderItem.updateMany({
      where: { id: { in: ids } },
      data: { status: 'SENT', ticketId: ticket.id, sentAt: now },
    });
    tickets.push({ id: ticket.id, code: ticket.code, station });
  }

  await logOrderEvent(
    tx,
    orderId,
    userId,
    'order.sent',
    `Comanda enviada a ${stations.map((s) => (s === 'KITCHEN' ? 'cocina' : 'barra')).join(' y ')}`,
    { tickets: tickets.map((t) => t.code) },
  );

  await syncOrderStatus(tx, orderId);
  await syncTableStatus(tx, order.tableId);
  return { tickets };
}

const TICKET_TO_ITEM_STATUS: Record<TicketStatus, 'SENT' | 'PREPARING' | 'READY' | 'DELIVERED' | 'CANCELLED'> = {
  NEW: 'SENT',
  PREPARING: 'PREPARING',
  READY: 'READY',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
};

const TICKET_FLOW: Record<TicketStatus, TicketStatus[]> = {
  NEW: ['PREPARING', 'READY', 'CANCELLED'],
  PREPARING: ['READY', 'NEW', 'CANCELLED'],
  READY: ['DELIVERED', 'PREPARING'],
  DELIVERED: ['READY'],
  CANCELLED: [],
};

/** Cambia el estado de una comanda y arrastra el de sus ítems. */
export async function setTicketStatus(
  tx: Tx,
  ticketId: string,
  status: TicketStatus,
  userId: string,
) {
  const ticket = await tx.ticket.findUnique({ where: { id: ticketId }, include: { order: true } });
  if (!ticket) throw notFound('Comanda no encontrada');
  if (ticket.status === status) return ticket;
  if (!TICKET_FLOW[ticket.status].includes(status)) {
    throw new ApiError(409, `Transición inválida: ${ticket.status} → ${status}`);
  }

  const now = new Date();
  const updated = await tx.ticket.update({
    where: { id: ticketId },
    data: {
      status,
      startedAt: status === 'PREPARING' ? (ticket.startedAt ?? now) : ticket.startedAt,
      readyAt: status === 'READY' ? now : status === 'PREPARING' ? null : ticket.readyAt,
      deliveredAt: status === 'DELIVERED' ? now : null,
    },
  });

  await tx.orderItem.updateMany({
    where: { ticketId, status: { not: 'CANCELLED' } },
    data: {
      status: TICKET_TO_ITEM_STATUS[status],
      readyAt: status === 'READY' ? now : undefined,
      deliveredAt: status === 'DELIVERED' ? now : undefined,
    },
  });

  await logOrderEvent(
    tx,
    ticket.orderId,
    userId,
    'ticket.status',
    `Comanda ${ticket.code} → ${status}`,
    { ticketId, status },
  );

  await syncOrderStatus(tx, ticket.orderId);
  return updated;
}

/** Cancela un ítem: los ya enviados quedan como CANCELLED para auditoría. */
export async function cancelItem(tx: Tx, itemId: string, userId: string, reason?: string | null) {
  const item = await tx.orderItem.findUnique({ where: { id: itemId }, include: { order: true } });
  if (!item) throw notFound('Producto no encontrado en la cuenta');
  if (item.order.status === 'CLOSED') throw conflict('La cuenta ya está cerrada');

  if (item.status === 'DRAFT') {
    await tx.orderItem.delete({ where: { id: itemId } });
    await logOrderEvent(tx, item.orderId, userId, 'item.removed', `Quitado del borrador: ${item.nameSnapshot}`);
  } else {
    await tx.orderItem.update({
      where: { id: itemId },
      data: { status: 'CANCELLED', cancelledReason: reason?.trim() || null },
    });
    await logOrderEvent(
      tx,
      item.orderId,
      userId,
      'item.cancelled',
      `Anulado (ya enviado): ${item.nameSnapshot}${reason ? ` — ${reason}` : ''}`,
    );
  }

  await recalcOrderTotals(tx, item.orderId);
  await syncOrderStatus(tx, item.orderId);
  return item;
}

export async function closeOrder(
  tx: Tx,
  orderId: string,
  userId: string,
  data: { paymentMethod: 'CASH' | 'CARD' | 'TRANSFER' | 'OTHER' | 'MIXED'; discount: number; tip: number },
) {
  const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) throw notFound('Cuenta no encontrada');
  if (order.status === 'CLOSED') throw conflict('La cuenta ya está cerrada');

  const pending = order.items.filter((i) => i.status === 'DRAFT');
  if (pending.length > 0) {
    throw conflict('Hay productos sin enviar a cocina/barra. Enviá o quitá el borrador antes de cerrar.');
  }

  const subtotal = order.items
    .filter((i) => i.status !== 'CANCELLED')
    .reduce((acc, i) => acc.plus(D(i.unitPrice.toString()).times(i.quantity)), D(0));
  const discount = D(data.discount);
  if (discount.greaterThan(subtotal)) throw badRequest('El descuento no puede superar el subtotal');
  const total = subtotal.minus(discount).plus(D(data.tip));

  const closed = await tx.order.update({
    where: { id: orderId },
    data: {
      status: 'CLOSED',
      subtotal,
      discount,
      tip: D(data.tip),
      total,
      paymentMethod: data.paymentMethod,
      closedAt: new Date(),
      closedById: userId,
    },
  });

  await tx.orderItem.updateMany({
    where: { orderId, status: { in: ['SENT', 'PREPARING', 'READY'] } },
    data: { status: 'DELIVERED', deliveredAt: new Date() },
  });
  await tx.ticket.updateMany({
    where: { orderId, status: { in: ['NEW', 'PREPARING', 'READY'] } },
    data: { status: 'DELIVERED', deliveredAt: new Date() },
  });

  await logOrderEvent(tx, orderId, userId, 'order.closed', `Cuenta cerrada por ${total.toString()}`, {
    paymentMethod: data.paymentMethod,
  });
  await syncTableStatus(tx, order.tableId);
  return closed;
}

export async function reopenOrder(tx: Tx, orderId: string, userId: string) {
  const order = await tx.order.findUnique({ where: { id: orderId } });
  if (!order) throw notFound('Cuenta no encontrada');
  if (order.status !== 'CLOSED') throw conflict('La cuenta no está cerrada');

  const reopened = await tx.order.update({
    where: { id: orderId },
    data: { status: 'IN_PROGRESS', closedAt: null, closedById: null, paymentMethod: null },
  });
  await logOrderEvent(tx, orderId, userId, 'order.reopened', 'Cuenta reabierta');
  await syncOrderStatus(tx, orderId);
  await syncTableStatus(tx, order.tableId);
  return reopened;
}

/**
 * Mueve ítems a otra cuenta existente o a una cuenta nueva en otra mesa.
 * Resuelve tanto "dividir cuenta" como "cambiar de mesa".
 */
export async function moveItems(
  tx: Tx,
  input: {
    itemIds: string[];
    targetOrderId?: string;
    targetTableId?: string;
    targetLabel?: string | null;
  },
  userId: string,
) {
  const items = await tx.orderItem.findMany({
    where: { id: { in: input.itemIds } },
    include: { order: true },
  });
  if (items.length === 0) throw badRequest('No se encontraron los productos indicados');

  const sourceIds = [...new Set(items.map((i) => i.orderId))];
  if (items.some((i) => i.order.status === 'CLOSED')) {
    throw conflict('No se pueden mover productos de una cuenta cerrada');
  }

  let targetOrderId = input.targetOrderId;

  if (!targetOrderId) {
    const tableId = input.targetTableId ?? items[0].order.tableId;
    if (!tableId) throw badRequest('Indicá la cuenta o la mesa destino');
    const table = await tx.table.findUnique({ where: { id: tableId } });
    if (!table || !table.active) throw badRequest('La mesa destino no está disponible');

    const created = await tx.order.create({
      data: {
        code: await nextOrderCode(tx),
        tableId,
        waiterId: userId,
        guests: 1,
        label: input.targetLabel?.trim() || 'Cuenta dividida',
        status: 'OPEN',
      },
    });
    targetOrderId = created.id;
  } else {
    const target = await tx.order.findUnique({ where: { id: targetOrderId } });
    if (!target) throw notFound('Cuenta destino no encontrada');
    if (target.status === 'CLOSED' || target.status === 'CANCELLED') {
      throw conflict('La cuenta destino está cerrada');
    }
  }

  if (sourceIds.includes(targetOrderId) && sourceIds.length === 1) {
    throw badRequest('La cuenta destino es la misma que la de origen');
  }

  await tx.orderItem.updateMany({
    where: { id: { in: input.itemIds } },
    data: { orderId: targetOrderId },
  });

  const summary = items.map((i) => `${i.quantity}× ${i.nameSnapshot}`).join(', ');
  for (const sourceId of sourceIds) {
    await logOrderEvent(tx, sourceId, userId, 'items.moved_out', `Se movieron productos: ${summary}`, {
      targetOrderId,
    });
    await recalcOrderTotals(tx, sourceId);
    await syncOrderStatus(tx, sourceId);
  }
  await logOrderEvent(tx, targetOrderId, userId, 'items.moved_in', `Recibió productos: ${summary}`, {
    sourceIds,
  });
  await recalcOrderTotals(tx, targetOrderId);
  await syncOrderStatus(tx, targetOrderId);

  const touchedTables = await tx.order.findMany({
    where: { id: { in: [...sourceIds, targetOrderId] } },
    select: { tableId: true },
  });
  for (const tableId of new Set(touchedTables.map((t) => t.tableId))) {
    await syncTableStatus(tx, tableId);
  }

  return { targetOrderId, moved: items.length };
}

export { SENT_ITEM_STATUSES, prisma };
