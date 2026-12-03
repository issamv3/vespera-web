import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';
import { inferRefererForUrl, isSafeExternalUrl } from '@/lib/url-safety';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get('url') || '';

  if (!isSafeExternalUrl(targetUrl)) {
    return NextResponse.json({ error: 'Invalid image URL' }, { status: 400 });
  }

  try {
    const referer = inferRefererForUrl(targetUrl);
    const res = await axios.get<ArrayBuffer>(targetUrl, {
      responseType: 'arraybuffer',
      timeout: 15000,
      maxContentLength: 10 * 1024 * 1024,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Referer: referer,
      },
    });

    const contentType = String(res.headers['content-type'] || '').toLowerCase();
    if (!contentType.startsWith('image/')) {
      return NextResponse.json({ error: 'Upstream resource is not an image' }, { status: 415 });
    }

    return new NextResponse(res.data, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Image unavailable' }, { status: 502 });
  }
}
