import type { Metadata } from 'next';
import { buildVideoObjectJsonLd } from '@/lib/seo';
import { resolveShortWatchUrl } from '@/lib/url-safety';
import { getWatchPageMetadata, loadWatchPageData } from '@/lib/watch-loader';
import WatchPageClient from '@/components/WatchPageClient';

export const dynamic = 'force-dynamic';

interface ShortWatchPageProps {
  params: Promise<{ source: string; slug: string[] }>;
  searchParams: Promise<{ ep?: string }>;
}

export async function generateMetadata({ params }: ShortWatchPageProps): Promise<Metadata> {
  const { source, slug } = await params;
  const resolvedUrl = resolveShortWatchUrl(source, slug) || '';
  return getWatchPageMetadata(resolvedUrl);
}

export default async function ShortWatchPage({ params, searchParams }: ShortWatchPageProps) {
  const { source, slug } = await params;
  const sp = await searchParams;
  const resolvedUrl = resolveShortWatchUrl(source, slug) || '';
  const data = await loadWatchPageData(resolvedUrl, sp.ep);
  const videoJsonLd = data.initialDetail
    ? buildVideoObjectJsonLd(data.initialDetail)
    : null;

  return (
    <>
      {videoJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }}
        />
      )}
      <WatchPageClient
        videoUrl={data.videoUrl}
        initialDetail={data.initialDetail}
        initialLinks={data.initialLinks}
        initialEpisodeUrl={data.initialEpisodeUrl}
        initialError={data.initialError}
      />
    </>
  );
}
