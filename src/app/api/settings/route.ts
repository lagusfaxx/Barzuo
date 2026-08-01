import { prisma } from '@/lib/db';
import { handler, parseBody, requireUser } from '@/lib/api';
import { settingsSchema } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handler(async () => {
    const rows = await prisma.siteSetting.findMany();
    return { settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  });
}

/** Upsert masivo de la configuración pública del sitio. */
export async function PUT(req: Request) {
  return handler(async () => {
    await requireUser('cms.settings');
    const data = await parseBody(req, settingsSchema);

    await prisma.$transaction(
      Object.entries(data).map(([key, value]) =>
        prisma.siteSetting.upsert({ where: { key }, create: { key, value }, update: { value } }),
      ),
    );

    return { ok: true };
  });
}
