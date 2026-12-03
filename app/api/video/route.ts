import { NextRequest, NextResponse } from 'next/server';
import { loadVideo } from '@/lib/scraper';
import { isAllowedSourceUrl } from '@/lib/url-safety';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get('url') || '';

  if (!isAllowedSourceUrl(url)) {
    return NextResponse.json({ error: 'Invalid or unsupported video URL' }, { status: 400 });
  }

  try {
    const detail = await loadVideo(url);
    if (!detail) {
      return NextResponse.json({ error: 'Video details not found' }, { status: 404 });
    }
    return NextResponse.json(detail);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load video details';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
