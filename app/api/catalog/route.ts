import { NextRequest, NextResponse } from 'next/server';
import { getMainPage } from '@/lib/scraper';
import type { SourceId } from '@/lib/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = parseInt(searchParams.get('category') || '0', 10);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const rawSource = searchParams.get('source') || 'brazzpw';
  const source: SourceId = rawSource === 'watchhentai' ? 'watchhentai' : 'brazzpw';
  const isShelf = searchParams.get('shelf') === '1';

  if (Number.isNaN(category) || category < 0 || category > 3) {
    return NextResponse.json({ error: 'Invalid category index' }, { status: 400 });
  }
  if (Number.isNaN(page) || page < 1 || page > 500) {
    return NextResponse.json({ error: 'Invalid page number' }, { status: 400 });
  }

  try {
    const data = await getMainPage(page, category, !isShelf, source);
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load catalog';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
