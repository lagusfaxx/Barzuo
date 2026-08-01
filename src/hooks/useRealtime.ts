'use client';

import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

export type RealtimeEvent =
  | 'orders:changed'
  | 'tickets:changed'
  | 'tables:changed'
  | 'menu:changed'
  | 'events:changed'
  | 'dashboard:changed';

export interface RealtimePayload {
  reason?: string;
  orderId?: string;
  ticketId?: string;
  tableId?: string;
  station?: 'KITCHEN' | 'BAR';
  at?: string;
}

let sharedSocket: Socket | null = null;

/** Una única conexión por pestaña, compartida por todas las pantallas. */
function getSocket(): Socket {
  if (!sharedSocket) {
    sharedSocket = io({
      path: '/api/realtime',
      transports: ['polling', 'websocket'],
      withCredentials: true,
      reconnectionDelay: 800,
      reconnectionDelayMax: 6000,
    });
  }
  return sharedSocket;
}

export type ConnectionState = 'connecting' | 'online' | 'offline';

/**
 * Suscribe la pantalla a los eventos de servicio. Cuando llega uno de los
 * eventos indicados se ejecuta `onEvent` (normalmente un `mutate()` de SWR),
 * de modo que POS, cocina y barra se actualizan sin refrescar la página.
 */
export function useRealtime(
  events: RealtimeEvent[],
  onEvent: (event: RealtimeEvent, payload: RealtimePayload) => void,
): ConnectionState {
  const [state, setState] = useState<ConnectionState>('connecting');
  const handlerRef = useRef(onEvent);
  handlerRef.current = onEvent;

  const keys = events.join('|');

  useEffect(() => {
    const socket = getSocket();
    const list = keys.split('|').filter(Boolean) as RealtimeEvent[];

    const onConnect = () => setState('online');
    const onDisconnect = () => setState('offline');
    const onError = () => setState('offline');

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onError);
    if (socket.connected) setState('online');

    const listeners = list.map((event) => {
      const fn = (payload: RealtimePayload) => handlerRef.current(event, payload ?? {});
      socket.on(event, fn);
      return [event, fn] as const;
    });

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onError);
      for (const [event, fn] of listeners) socket.off(event, fn);
    };
  }, [keys]);

  return state;
}

/** Reloj compartido que refresca los contadores "hace X min" del POS/KDS. */
export function useTicker(intervalMs = 30_000): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return tick;
}
