import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Health check para Coolify: verifica proceso + conectividad con Postgres. */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: 'ok', db: 'up', at: new Date().toISOString() });
  } catch (error) {
    console.error('[health] base de datos inaccesible:', error);
    return NextResponse.json({ status: 'degraded', db: 'down' }, { status: 503 });
  }
}
