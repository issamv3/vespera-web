import { NextRequest, NextResponse } from 'next/server';
import { getTopics, getTopicVideos } from '@/lib/scraper';
import { isAllowedSourceUrl } from '@/lib/url-safety';
import type { SourceId } from '@/lib/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get('url') || '';
  const name = (searchParams.get('name') || 'Topic').trim();
  const page = parseInt(searchParams.get('page') || '1', 10);
  const rawSource = searchParams.get('source') || 'brazzpw';
  const source: SourceId = rawSource === 'watchhentai' ? 'watchhentai' : 'brazzpw';

  if (!url) {
    try {
      const topics = await getTopics(source);
      return NextResponse.json({ topics, source });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load topics';
      return NextResponse.json({ error: message }, { status: 502 });
    }
  }

  if (!isAllowedSourceUrl(url)) {
    return NextResponse.json({ error: 'Invalid topic URL' }, { status: 400 });
  }
  if (Number.isNaN(page) || page < 1 || page > 500) {
    return NextResponse.json({ error: 'Invalid page number' }, { status: 400 });
  }

  try {
    const data = await getTopicVideos(url, name, page);
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load topic videos';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
