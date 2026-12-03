import axios from 'axios';
import { NextRequest, NextResponse } from 'next/server';
import { rewriteM3u8Playlist } from '@/lib/scraper-parser';
import { isSafeExternalUrl, MAIN_URL } from '@/lib/url-safety';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const targetUrl = searchParams.get('url') || '';
  const rawReferer = searchParams.get('referer') || `${MAIN_URL}/`;

  if (!isSafeExternalUrl(targetUrl)) {
    return NextResponse.json({ error: 'Invalid stream URL' }, { status: 400 });
  }

  const referer = isSafeExternalUrl(rawReferer) ? rawReferer : `${MAIN_URL}/`;

  try {
    const res = await axios.get<ArrayBuffer>(targetUrl, {
      responseType: 'arraybuffer',
      timeout: 25000,
      maxContentLength: 50 * 1024 * 1024,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        Referer: referer,
        Origin: new URL(referer).origin,
      },
    });

    const contentType = String(res.headers['content-type'] || '').toLowerCase();
    const pathname = new URL(targetUrl).pathname.toLowerCase();
    const isPlaylistHint =
      contentType.includes('mpegurl') ||
      contentType.includes('x-mpegurl') ||
      pathname.endsWith('.m3u8');

    if (isPlaylistHint) {
      const text = Buffer.from(res.data).toString('utf8');
      if (text.includes('#EXTM3U')) {
        const rewritten = rewriteM3u8Playlist(text, targetUrl, referer, '/api/proxy/hls');
        return new NextResponse(rewritten, {
          status: 200,
          headers: {
            'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        });
      }
    }

    // Fallback check in case playlist lacked .m3u8 extension or standard content-type
    if (res.data.byteLength < 256 * 1024) {
      const preview = Buffer.from(res.data).toString('utf8');
      if (preview.trimStart().startsWith('#EXTM3U')) {
        const rewritten = rewriteM3u8Playlist(preview, targetUrl, referer, '/api/proxy/hls');
        return new NextResponse(rewritten, {
          status: 200,
          headers: {
            'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        });
      }
    }

    return new NextResponse(res.data, {
      status: 200,
      headers: {
        'Content-Type': contentType || 'application/octet-stream',
        'Cache-Control': 'public, max-age=300',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Upstream stream fetch failed' }, { status: 502 });
  }
}
