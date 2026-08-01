import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { createSession, verifyPassword, hashPassword } from '@/lib/auth';
import { handler, parseBody, ApiError } from '@/lib/api';
import { loginSchema } from '@/lib/validators';
import { homeRouteForRole } from '@/lib/rbac';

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

export async function POST(req: Request) {
  return handler(async () => {
    const { email, password } = await parseBody(req, loginSchema);

    const user = await prisma.user.findUnique({ where: { email } });
    const ok = await verifyPassword(password, user?.passwordHash ?? (await getDecoyHash()));

    if (!user || !ok) throw new ApiError(401, 'Email o contraseña incorrectos');
    if (!user.active) throw new ApiError(403, 'Tu usuario está bloqueado. Contactá al administrador.');

    await createSession(user, {
      userAgent: req.headers.get('user-agent'),
      ip: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
    });

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'login', entity: 'User', entityId: user.id },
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
