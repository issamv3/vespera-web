import { NextRequest, NextResponse } from 'next/server';
import { buildXmlUrlSet, getSiteBaseUrl, type SitemapUrlEntry } from '@/lib/seo';

export const revalidate = 3600;

export async function GET(req: NextRequest) {
  const baseUrl = getSiteBaseUrl(req.url);
  const lastmod = new Date().toISOString();

  const entries: SitemapUrlEntry[] = [
    {
      loc: `${baseUrl}/`,
      lastmod,
      changefreq: 'hourly',
      priority: 1.0,
    },
    {
      loc: `${baseUrl}/hentai`,
      lastmod,
      changefreq: 'hourly',
      priority: 0.95,
    },
    {
      loc: `${baseUrl}/brazz`,
      lastmod,
      changefreq: 'hourly',
      priority: 0.95,
    },
    {
      loc: `${baseUrl}/trending`,
      lastmod,
      changefreq: 'hourly',
      priority: 0.9,
    },
    {
      loc: `${baseUrl}/topics`,
      lastmod,
      changefreq: 'daily',
      priority: 0.85,
    },
    {
      loc: `${baseUrl}/privacy`,
      lastmod,
      changefreq: 'monthly',
      priority: 0.3,
    },
    {
      loc: `${baseUrl}/terms`,
      lastmod,
      changefreq: 'monthly',
      priority: 0.3,
    },
  ];

  const xml = buildXmlUrlSet(entries);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
