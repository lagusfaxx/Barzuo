import 'server-only';
import { prisma } from './db';
import { slugify } from './validators';

type SluggedModel = 'event' | 'menuCategory' | 'menuProduct' | 'eventCategory';

/** Genera un slug único añadiendo sufijo numérico si hace falta. */
export async function uniqueSlug(
  model: SluggedModel,
  source: string,
  ignoreId?: string,
): Promise<string> {
  const base = slugify(source) || 'item';
  let candidate = base;
  let n = 1;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const delegate = prisma[model] as unknown as {
      findFirst: (args: unknown) => Promise<{ id: string } | null>;
    };
    const existing = await delegate.findFirst({
      where: { slug: candidate, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) },
      select: { id: true },
    });
    if (!existing) return candidate;
    n += 1;
    candidate = `${base}-${n}`;
  }
}
