import { getCurrentUser } from '@/lib/auth';
import { handler } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handler(async () => {
    const user = await getCurrentUser();
    return { user };
  });
}
