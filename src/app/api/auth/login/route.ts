import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { createSession, verifyPassword, hashPassword } from '@/lib/auth';
import { handler, parseBody, ApiError } from '@/lib/api';
import { loginSchema } from '@/lib/validators';
import { homeRouteForRole } from '@/lib/rbac';
import { clientIp, rateLimit, resetRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * Hash señuelo: se compara igual cuando el email no existe para que el tiempo
 * de respuesta no delate qué cuentas están registradas.
 */
let decoyHash: string | null = null;
async function getDecoyHash() {
  decoyHash ??= await hashPassword('decoy-password-not-in-use');
  return decoyHash;
}

// 10 intentos fallidos por IP cada 5 minutos: frena la fuerza bruta sin
// molestar a un equipo que comparte la conexión del local.
const LOGIN_LIMIT = 10;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;

export async function POST(req: Request) {
  return handler(async () => {
    const ip = clientIp(req);
    const limit = rateLimit(`login:${ip}`, LOGIN_LIMIT, LOGIN_WINDOW_MS);
    if (!limit.allowed) {
      throw new ApiError(
        429,
        `Demasiados intentos fallidos. Probá de nuevo en ${Math.ceil(limit.retryAfterSeconds / 60)} minuto(s).`,
      );
    }

    const { email, password } = await parseBody(req, loginSchema);

    const user = await prisma.user.findUnique({ where: { email } });
    const ok = await verifyPassword(password, user?.passwordHash ?? (await getDecoyHash()));

    if (!user || !ok) throw new ApiError(401, 'Email o contraseña incorrectos');
    if (!user.active) throw new ApiError(403, 'Tu usuario está bloqueado. Contactá al administrador.');

    resetRateLimit(`login:${ip}`);

    await createSession(user, { userAgent: req.headers.get('user-agent'), ip });

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'login', entity: 'User', entityId: user.id, ip },
    });

    return {
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      redirectTo: homeRouteForRole(user.role),
    };
  });
}

export function GET() {
  return NextResponse.json({ error: 'Método no permitido' }, { status: 405 });
}
