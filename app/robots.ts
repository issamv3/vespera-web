import type { MetadataRoute } from 'next';
import { getSiteBaseUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteBaseUrl();
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/hentai',
          '/hentai/',
          '/brazz',
          '/brazz/',
          '/trending',
          '/topics',
          '/watch/',
          '/privacy',
          '/terms',
        ],
        disallow: ['/api/', '/offline', '/watchlist'],
      },
    ],
    sitemap: [
      `${baseUrl}/sitemap.xml`,
      `${baseUrl}/sitemap-core.xml`,
      `${baseUrl}/sitemap-hentai.xml`,
      `${baseUrl}/sitemap-brazz.xml`,
    ],
    host: baseUrl,
  };
}
