import { destroySession } from '@/lib/auth';
import { handler } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function POST() {
  return handler(async () => {
    await destroySession();
    return { ok: true };
  });
}
