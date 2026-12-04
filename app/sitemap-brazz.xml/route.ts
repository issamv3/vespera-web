import { NextRequest, NextResponse } from 'next/server';
import { getCategoriesForSource } from '@/lib/categories';
import { getMainPage, getTopics } from '@/lib/scraper';
import {
  buildTopicHref,
  buildXmlUrlSet,
  getSiteBaseUrl,
  type SitemapUrlEntry,
} from '@/lib/seo';
import { encodeWatchPath } from '@/lib/url-safety';

export const revalidate = 3600;

export async function GET(req: NextRequest) {
  const baseUrl = getSiteBaseUrl(req.url);
  const lastmod = new Date().toISOString();

  const entries: SitemapUrlEntry[] = [
    {
      loc: `${baseUrl}/brazz`,
      lastmod,
      changefreq: 'hourly',
      priority: 0.95,
    },
  ];

  const seenLocs = new Set<string>(entries.map((e) => e.loc));
  const pushUnique = (entry: SitemapUrlEntry) => {
    if (!seenLocs.has(entry.loc)) {
      seenLocs.add(entry.loc);
      entries.push(entry);
    }
  };

  // All BrazzPW primary categories
  for (const cat of getCategoriesForSource('brazzpw')) {
    pushUnique({
      loc: `${baseUrl}/brazz/${cat.slug}`,
      lastmod,
      changefreq: 'hourly',
      priority: 0.9,
    });
  }

  const [topicsRes, newestRes, watchingRes, topRatedRes, mostViewedRes] =
    await Promise.allSettled([
      getTopics('brazzpw'),
      getMainPage(1, 0, false, 'brazzpw'),
      getMainPage(1, 1, false, 'brazzpw'),
      getMainPage(1, 2, false, 'brazzpw'),
      getMainPage(1, 3, false, 'brazzpw'),
    ]);

  if (topicsRes.status === 'fulfilled') {
    for (const topic of topicsRes.value) {
      pushUnique({
        loc: `${baseUrl}${buildTopicHref(topic, 'brazzpw')}`,
        lastmod,
        changefreq: 'daily',
        priority: 0.78,
      });
    }
  }

  for (const catalogRes of [newestRes, watchingRes, topRatedRes, mostViewedRes]) {
    if (catalogRes.status !== 'fulfilled' || !catalogRes.value?.items) continue;
    for (const item of catalogRes.value.items.slice(0, 32)) {
      const watchPath = encodeWatchPath(item.url);
      pushUnique({
        loc: `${baseUrl}${watchPath}`,
        lastmod,
        changefreq: 'daily',
        priority: 0.75,
        imageUrl: item.posterUrl,
        imageTitle: item.title,
      });
    }
  }

  const xml = buildXmlUrlSet(entries);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
