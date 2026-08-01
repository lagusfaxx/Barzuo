import { prisma } from '@/lib/db';
import { conflict, handler, parseBody, requireUser } from '@/lib/api';
import { hashPassword } from '@/lib/auth';
import { userUpdateSchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

const SAFE_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

/** Evita que el sistema se quede sin ningún administrador activo. */
async function assertNotLastAdmin(userId: string) {
  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target || target.role !== 'ADMIN' || !target.active) return;
  const admins = await prisma.user.count({ where: { role: 'ADMIN', active: true } });
  if (admins <= 1) {
    throw conflict('Debe existir al menos un administrador activo en el sistema');
  }
}

export async function PATCH(req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const admin = await requireUser('cms.users');
    const data = await parseBody(req, userUpdateSchema);

    if (data.active === false || (data.role && data.role !== 'ADMIN')) {
      await assertNotLastAdmin(id);
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.active !== undefined ? { active: data.active } : {}),
        ...(data.password ? { passwordHash: await hashPassword(data.password) } : {}),
      },
      select: SAFE_SELECT,
    });

    // Cambiar contraseña, rol o bloquear cierra todas las sesiones abiertas.
    if (data.password || data.active === false || data.role) {
      await prisma.session.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await prisma.auditLog.create({
      data: { userId: admin.id, action: 'update', entity: 'User', entityId: id },
    });
    return { user };
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  return handler(async () => {
    const { id } = await params;
    const admin = await requireUser('cms.users');
    if (admin.id === id) throw conflict('No podés eliminar tu propio usuario');
    await assertNotLastAdmin(id);

    // Si tiene actividad operativa se bloquea en vez de borrarse, para no
    // perder la trazabilidad de las cuentas que atendió.
    const activity = await prisma.order.count({ where: { waiterId: id } });
    if (activity > 0) {
      await prisma.user.update({ where: { id }, data: { active: false } });
      await prisma.session.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return {
        ok: true,
        blocked: true,
        message: 'El usuario tiene historial de servicio: se bloqueó en lugar de eliminarse.',
      };
    }

    await prisma.user.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: admin.id, action: 'delete', entity: 'User', entityId: id },
    });
    return { ok: true, blocked: false };
  });
}
