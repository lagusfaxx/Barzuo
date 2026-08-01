import 'server-only';

/**
 * Limitador de intentos en memoria (ventana deslizante simple).
 *
 * Suficiente para el caso de uso: una sola instancia del bar frenando fuerza
 * bruta contra el login. Si algún día se escala a varias réplicas, hay que
 * mover el contador a Redis o a la base.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

// Limpieza periódica para que el mapa no crezca sin control.
const CLEANUP_INTERVAL = 10 * 60 * 1000;
const g = globalThis as unknown as { __barzuoRateCleanup?: NodeJS.Timeout };
if (!g.__barzuoRateCleanup) {
  g.__barzuoRateCleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets) if (bucket.resetAt < now) buckets.delete(key);
  }, CLEANUP_INTERVAL);
  g.__barzuoRateCleanup.unref?.();
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  return { allowed: true, remaining: limit - bucket.count, retryAfterSeconds: 0 };
}

/** Éxito: libera el contador para no penalizar a quien ya se autenticó. */
export function resetRateLimit(key: string) {
  buckets.delete(key);
}

/** IP del cliente respetando el proxy inverso de Coolify. */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') ?? 'desconocida';
}
