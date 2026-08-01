/**
 * Servidor custom de BARZUO.
 *
 * Next.js y Socket.IO comparten el mismo proceso y el mismo puerto HTTP: es lo
 * que permite que un route handler emita en tiempo real hacia POS, cocina y
 * barra sin infraestructura extra, y que Coolify sólo tenga que exponer un
 * único servicio con WebSockets habilitados.
 */
import { createServer } from 'node:http';
import next from 'next';
import { Server as IOServer, type Socket } from 'socket.io';
import { jwtVerify } from 'jose';
import { parse as parseCookie } from 'node:querystring';

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || '0.0.0.0';
const port = parseInt(process.env.PORT || '3000', 10);

const SESSION_COOKIE = 'barzuo_session';

type Role = 'ADMIN' | 'MANAGER' | 'WAITER' | 'KITCHEN' | 'BAR';

/** Salas permitidas por rol: el KDS de cocina no recibe eventos de barra. */
const ROOMS_BY_ROLE: Record<Role, string[]> = {
  ADMIN: ['pos', 'kds:KITCHEN', 'kds:BAR', 'admin'],
  MANAGER: ['pos', 'kds:KITCHEN', 'kds:BAR', 'admin'],
  WAITER: ['pos'],
  KITCHEN: ['kds:KITCHEN'],
  BAR: ['kds:BAR'],
};

function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  const parsed = parseCookie(header.replace(/;\s*/g, '&'));
  const value = parsed[name];
  return Array.isArray(value) ? value[0] : value;
}

async function main() {
  const app = next({ dev, hostname, port });
  const handle = app.getRequestHandler();
  await app.prepare();

  const httpServer = createServer((req, res) => {
    handle(req, res).catch((err) => {
      console.error('[next] error atendiendo la petición:', err);
      res.statusCode = 500;
      res.end('Internal Server Error');
    });
  });

  const io = new IOServer(httpServer, {
    path: '/api/realtime',
    // Detrás del proxy de Coolify conviene arrancar por polling y subir a WS.
    transports: ['polling', 'websocket'],
    cors: { origin: false },
    pingInterval: 25_000,
    pingTimeout: 20_000,
  });

  const secretValue = process.env.AUTH_SECRET;
  if (!secretValue || secretValue.length < 32) {
    throw new Error('AUTH_SECRET no está definido o es demasiado corto (mínimo 32 caracteres).');
  }
  const secret = new TextEncoder().encode(secretValue);

  // Sólo usuarios autenticados entran al canal de tiempo real, y sólo a las
  // salas que su rol habilita.
  io.use(async (socket: Socket, nextFn: (err?: Error) => void) => {
    try {
      const token = readCookie(socket.request.headers.cookie, SESSION_COOKIE);
      if (!token) return nextFn(new Error('unauthorized'));
      const { payload } = await jwtVerify(token, secret, { issuer: 'barzuo' });
      const role = payload.role as Role;
      if (!role || !ROOMS_BY_ROLE[role]) return nextFn(new Error('unauthorized'));
      socket.data.userId = payload.sub;
      socket.data.role = role;
      return nextFn();
    } catch {
      return nextFn(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const role = socket.data.role as Role;
    const allowed = ROOMS_BY_ROLE[role];
    socket.join(allowed);
    socket.emit('ready', { rooms: allowed, role });

    socket.on('disconnect', () => {
      /* Socket.IO limpia las salas automáticamente */
    });
  });

  // Publicamos la instancia para que los route handlers puedan emitir.
  (globalThis as unknown as { __barzuoIO?: IOServer }).__barzuoIO = io;

  httpServer.listen(port, hostname, () => {
    console.log(`▲ BARZUO listo en http://${hostname}:${port} (${dev ? 'dev' : 'producción'})`);
    console.log(`  Tiempo real: Socket.IO en path /api/realtime`);
  });

  const shutdown = (signal: string) => {
    console.log(`\n${signal} recibido, cerrando…`);
    io.close();
    httpServer.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 8000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('No se pudo arrancar el servidor:', err);
  process.exit(1);
});
