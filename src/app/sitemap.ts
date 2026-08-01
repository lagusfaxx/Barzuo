import type { MetadataRoute } from 'next';
import { prisma } from '@/lib/db';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: 'daily', priority: 1 },
    { url: `${siteUrl}/eventos`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/menu`, changeFrequency: 'weekly', priority: 0.8 },
  ];

  try {
    const events = await prisma.event.findMany({
      where: { status: { in: ['PUBLISHED', 'SOLD_OUT'] } },
      select: { slug: true, updatedAt: true },
      orderBy: { startsAt: 'desc' },
      take: 200,
    });
    return [
      ...base,
      ...events.map((e) => ({
        url: `${siteUrl}/eventos/${e.slug}`,
        lastModified: e.updatedAt,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      })),
    ];
  } catch (error) {
    // Sin base disponible el sitemap igual responde con las rutas fijas.
    console.error('[sitemap] no se pudieron leer los eventos:', error);
    return base;
  }
}
