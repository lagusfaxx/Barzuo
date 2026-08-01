import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import { Readable } from 'node:stream';
import { uploadDir } from '@/lib/uploads';

export const runtime = 'nodejs';

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
};

/** Sirve las imágenes subidas desde el volumen persistente. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;

  // El nombre nunca puede escapar del directorio de uploads.
  const safe = path.basename(name);
  if (safe !== name || safe.startsWith('.')) {
    return new NextResponse('Nombre inválido', { status: 400 });
  }

  const ext = path.extname(safe).toLowerCase();
  const type = MIME[ext];
  if (!type) return new NextResponse('Formato no soportado', { status: 400 });

  const filePath = path.join(uploadDir(), safe);
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return new NextResponse('No encontrado', { status: 404 });

    const stream = Readable.toWeb(createReadStream(filePath)) as WebReadableStream<Uint8Array>;
    return new NextResponse(stream as unknown as BodyInit, {
      headers: {
        'Content-Type': type,
        'Content-Length': String(info.size),
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new NextResponse('No encontrado', { status: 404 });
  }
}
