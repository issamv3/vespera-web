import { NextRequest, NextResponse } from 'next/server';
import { quickSearch, searchVideos } from '@/lib/scraper';
import type { SourceId } from '@/lib/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').trim();
  const page = parseInt(searchParams.get('page') || '1', 10);
  const quick = searchParams.get('quick') === '1';
  const rawSource = searchParams.get('source') || 'brazzpw';
  const source: SourceId = rawSource === 'watchhentai' ? 'watchhentai' : 'brazzpw';

  if (!q) {
    return NextResponse.json({ error: 'Search query is required' }, { status: 400 });
  }
  if (q.length > 120) {
    return NextResponse.json({ error: 'Search query is too long' }, { status: 400 });
  }
  if (Number.isNaN(page) || page < 1 || page > 500) {
    return NextResponse.json({ error: 'Invalid page number' }, { status: 400 });
  }

  try {
    if (quick) {
      const items = await quickSearch(q, source);
      return NextResponse.json({ query: q, source, items: items.slice(0, 8) });
    }
    const data = await searchVideos(q, page, source);
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Search failed';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
