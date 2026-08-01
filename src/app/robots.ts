import type { MetadataRoute } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

/** Las áreas internas nunca deben indexarse. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/pos', '/kds', '/login', '/api'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
