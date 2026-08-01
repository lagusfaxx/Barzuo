import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { hashPassword } from '@/lib/auth';
import { userCreateSchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

const SAFE_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

export async function GET() {
  return handler(async () => {
    await requireUser('cms.users');
    const users = await prisma.user.findMany({
      select: SAFE_SELECT,
      orderBy: [{ active: 'desc' }, { role: 'asc' }, { name: 'asc' }],
    });
    return { users };
  });
}

export async function POST(req: Request) {
  return handler(async () => {
    const admin = await requireUser('cms.users');
    const data = await parseBody(req, userCreateSchema);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        role: data.role,
        active: data.active,
        passwordHash: await hashPassword(data.password),
      },
      select: SAFE_SELECT,
    });

    await prisma.auditLog.create({
      data: { userId: admin.id, action: 'create', entity: 'User', entityId: user.id },
    });
    return { user };
  });
}
