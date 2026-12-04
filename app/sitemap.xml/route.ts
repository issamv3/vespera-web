import { NextRequest, NextResponse } from 'next/server';
import { buildXmlSitemapIndex, getSiteBaseUrl } from '@/lib/seo';

export const revalidate = 3600;

export async function GET(req: NextRequest) {
  const baseUrl = getSiteBaseUrl(req.url);
  const lastmod = new Date().toISOString();

  const xml = buildXmlSitemapIndex([
    { loc: `${baseUrl}/sitemap-core.xml`, lastmod },
    { loc: `${baseUrl}/sitemap-hentai.xml`, lastmod },
    { loc: `${baseUrl}/sitemap-brazz.xml`, lastmod },
  ]);

  return new NextResponse(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
