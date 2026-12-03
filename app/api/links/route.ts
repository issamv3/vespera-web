import { NextRequest, NextResponse } from 'next/server';
import { loadLinks } from '@/lib/scraper';
import { isAllowedSourceUrl } from '@/lib/url-safety';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const data = searchParams.get('data') || '';

  if (!isAllowedSourceUrl(data)) {
    return NextResponse.json({ error: 'Invalid or unsupported player URL' }, { status: 400 });
  }

  try {
    const links = await loadLinks(data);
    return NextResponse.json({ links });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to resolve stream links';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
