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
import { WATCHHENTAI_GENRES } from '@/lib/watchhentai-parser';

export const revalidate = 3600;

export async function GET(req: NextRequest) {
  const baseUrl = getSiteBaseUrl(req.url);
  const lastmod = new Date().toISOString();

  const entries: SitemapUrlEntry[] = [
    {
      loc: `${baseUrl}/hentai`,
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

  // All Hentai primary categories
  for (const cat of getCategoriesForSource('watchhentai')) {
    pushUnique({
      loc: `${baseUrl}/hentai/${cat.slug}`,
      lastmod,
      changefreq: 'hourly',
      priority: 0.9,
    });
  }

  const [topicsRes, recentRes, seriesRes, uncensoredRes, threeDRes] =
    await Promise.allSettled([
      getTopics('watchhentai'),
      getMainPage(1, 0, false, 'watchhentai'),
      getMainPage(1, 1, false, 'watchhentai'),
      getMainPage(1, 2, false, 'watchhentai'),
      getMainPage(1, 3, false, 'watchhentai'),
    ]);

  const genres =
    topicsRes.status === 'fulfilled' && topicsRes.value.length > 0
      ? topicsRes.value
      : WATCHHENTAI_GENRES;

  for (const genre of genres) {
    pushUnique({
      loc: `${baseUrl}${buildTopicHref(genre, 'watchhentai')}`,
      lastmod,
      changefreq: 'daily',
      priority: 0.8,
    });
  }

  for (const catalogRes of [seriesRes, recentRes, uncensoredRes, threeDRes]) {
    if (catalogRes.status !== 'fulfilled' || !catalogRes.value?.items) continue;
    for (const item of catalogRes.value.items.slice(0, 32)) {
      const watchPath = encodeWatchPath(item.url);
      pushUnique({
        loc: `${baseUrl}${watchPath}`,
        lastmod,
        changefreq: 'daily',
        priority: item.url.includes('/series/') ? 0.85 : 0.78,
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
