import { NextRequest, NextResponse } from 'next/server';
import { getVideoPreviewUrl, getWatchHentaiPreviewFrames } from '@/lib/scraper';
import { isAllowedWatchHentaiUrl } from '@/lib/url-safety';

export async function GET(req: NextRequest) {
  const postId = req.nextUrl.searchParams.get('postId') || '';
  const source = req.nextUrl.searchParams.get('source') || 'brazzpw';
  const url = req.nextUrl.searchParams.get('url') || '';

  if (source === 'watchhentai') {
    if (!isAllowedWatchHentaiUrl(url)) {
      return NextResponse.json({ error: 'Valid WatchHentai URL is required' }, { status: 400 });
    }
    try {
      const frames = await getWatchHentaiPreviewFrames(url);
      return NextResponse.json({ previewUrl: null, previewThumbs: frames });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to resolve preview frames';
      return NextResponse.json({ error: message }, { status: 502 });
    }
  }

  if (!/^\d+$/.test(postId.trim())) {
    return NextResponse.json({ error: 'Valid numeric postId is required' }, { status: 400 });
  }

  try {
    const previewUrl = await getVideoPreviewUrl(postId);
    if (!previewUrl) {
      return NextResponse.json({ previewUrl: null }, { status: 404 });
    }
    return NextResponse.json({ previewUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to resolve preview';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
