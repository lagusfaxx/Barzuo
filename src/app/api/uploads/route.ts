import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { badRequest, forbidden, handler, requireUser } from '@/lib/api';
import { canAny } from '@/lib/rbac';
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES, uploadDir } from '@/lib/uploads';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Subida de imágenes del CMS a un volumen persistente (afiches, productos). */
export async function POST(req: Request) {
  return handler(async () => {
    const user = await requireUser();
    if (!canAny(user.role, ['cms.events', 'cms.menu', 'cms.gallery'])) throw forbidden();

    const form = await req.formData().catch(() => null);
    const file = form?.get('file');
    if (!(file instanceof File)) throw badRequest('No se recibió ningún archivo');
    if (file.size === 0) throw badRequest('El archivo está vacío');
    if (file.size > MAX_UPLOAD_BYTES) throw badRequest('La imagen supera el máximo de 6 MB');

    const ext = ALLOWED_IMAGE_TYPES.get(file.type);
    if (!ext) throw badRequest('Formato no permitido. Usá JPG, PNG, WEBP, AVIF o GIF.');

    // Nombre generado en el servidor: nunca se confía en el nombre del cliente.
    const name = `${Date.now()}-${randomUUID()}.${ext}`;
    const dir = uploadDir();
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));

    return { url: `/api/uploads/${name}`, name, size: file.size };
  });
}
