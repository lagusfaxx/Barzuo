import 'server-only';
import type { Server as IOServer } from 'socket.io';

/**
 * El servidor custom (server.ts) monta Socket.IO en el mismo proceso que Next y
 * publica la instancia aquí, de modo que cualquier route handler pueda emitir
 * sin depender de un broker externo.
 */
const g = globalThis as unknown as { __barzuoIO?: IOServer };

export function setIO(io: IOServer) {
  g.__barzuoIO = io;
}

export function getIO(): IOServer | undefined {
  return g.__barzuoIO;
}

/** Salas de difusión: cada pantalla se suscribe sólo a lo que le compete. */
export const ROOMS = {
  pos: 'pos',
  kitchen: 'kds:KITCHEN',
  bar: 'kds:BAR',
  admin: 'admin',
} as const;

export type RealtimeEvent =
  | 'orders:changed'
  | 'tickets:changed'
  | 'tables:changed'
  | 'menu:changed'
  | 'events:changed'
  | 'dashboard:changed';

export interface RealtimePayload {
  /** Motivo del cambio, útil para toasts y sonidos en el KDS */
  reason?: string;
  orderId?: string;
  ticketId?: string;
  tableId?: string;
  station?: 'KITCHEN' | 'BAR';
  at?: string;
}

export function emitTo(rooms: string[], event: RealtimeEvent, payload: RealtimePayload = {}) {
  const io = getIO();
  if (!io) return;
  io.to(rooms).emit(event, { ...payload, at: new Date().toISOString() });
}

/** Notifica a todas las pantallas operativas que el estado de servicio cambió. */
export function broadcastService(event: RealtimeEvent, payload: RealtimePayload = {}) {
  const rooms: string[] = [ROOMS.pos, ROOMS.admin];
  if (payload.station === 'KITCHEN') rooms.push(ROOMS.kitchen);
  else if (payload.station === 'BAR') rooms.push(ROOMS.bar);
  else rooms.push(ROOMS.kitchen, ROOMS.bar);
  emitTo(rooms, event, payload);
}
