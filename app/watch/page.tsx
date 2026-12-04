import type { Metadata } from 'next';
import { buildVideoObjectJsonLd } from '@/lib/seo';
import { getWatchPageMetadata, loadWatchPageData } from '@/lib/watch-loader';
import WatchPageClient from '@/components/WatchPageClient';

export const dynamic = 'force-dynamic';

interface WatchPageProps {
  searchParams: Promise<{ url?: string; ep?: string }>;
}

export async function generateMetadata({ searchParams }: WatchPageProps): Promise<Metadata> {
  const params = await searchParams;
  return getWatchPageMetadata(params.url || '');
}

export default async function WatchPage({ searchParams }: WatchPageProps) {
  const params = await searchParams;
  const data = await loadWatchPageData(params.url || '', params.ep);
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
