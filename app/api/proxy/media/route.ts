import { NextRequest, NextResponse } from 'next/server';
import { inferRefererForUrl, isSafeExternalUrl } from '@/lib/url-safety';

const ALLOWED_MEDIA_PREFIXES = [
  'video/',
  'application/octet-stream',
  'image/gif',
  'image/webp',
  'image/jpeg',
  'image/png',
];

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get('url');
  const rawReferer = req.nextUrl.searchParams.get('referer');
  const isDownload = req.nextUrl.searchParams.get('download') === '1';
  const rawFilename = req.nextUrl.searchParams.get('filename') || '';

  if (!rawUrl || !isSafeExternalUrl(rawUrl)) {
    return NextResponse.json({ error: 'Invalid media URL' }, { status: 400 });
  }

  const referer =
    rawReferer && isSafeExternalUrl(rawReferer) ? rawReferer : inferRefererForUrl(rawUrl);

  const rangeHeader = req.headers.get('range');
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  try {
    const headers: Record<string, string> = {
      Referer: referer,
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    };
    if (rangeHeader) {
      headers.Range = rangeHeader;
    }

    const upstream = await fetch(rawUrl, {
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: 'Failed to load media stream' },
        { status: upstream.status }
      );
    }

    const contentType = upstream.headers.get('content-type') || 'video/mp4';
    if (!ALLOWED_MEDIA_PREFIXES.some((prefix) => contentType.toLowerCase().startsWith(prefix))) {
      return NextResponse.json({ error: 'Unsupported media type' }, { status: 415 });
    }

    const responseHeaders = new Headers({
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600',
      'Accept-Ranges': 'bytes',
    });

    if (isDownload) {
      const sanitizedBase =
        rawFilename
          .replace(/\.mp4$/i, '')
          .replace(/[^a-zA-Z0-9._\-\s]/g, '')
          .trim()
          .replace(/\s+/g, '-')
          .slice(0, 96) || 'vespera-video';
      responseHeaders.set('Content-Disposition', `attachment; filename="${sanitizedBase}.mp4"`);
      responseHeaders.set('X-Content-Type-Options', 'nosniff');
    }

    const contentLength = upstream.headers.get('content-length');
    const contentRange = upstream.headers.get('content-range');
    if (contentLength) responseHeaders.set('Content-Length', contentLength);
    if (contentRange) responseHeaders.set('Content-Range', contentRange);

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json({ error: 'Media proxy fetch failed' }, { status: 502 });
  } finally {
    clearTimeout(timeoutId);
  }
}
