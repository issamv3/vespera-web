import type { Metadata } from 'next';
import { loadLinks, loadVideo } from '@/lib/scraper';
import type { StreamLink, VideoDetail } from '@/lib/types';
import { isAllowedSourceUrl } from '@/lib/url-safety';
import WatchPageClient from '@/components/WatchPageClient';

export const dynamic = 'force-dynamic';

interface WatchPageProps {
  searchParams: Promise<{ url?: string; ep?: string }>;
}

export async function generateMetadata({ searchParams }: WatchPageProps): Promise<Metadata> {
  const params = await searchParams;
  const rawUrl = params.url || '';
  if (!isAllowedSourceUrl(rawUrl)) {
    return { title: 'Watch Video — Vespera' };
  }
  try {
    const detail = await loadVideo(rawUrl);
    if (detail?.title) {
      return {
        title: `${detail.title} — Vespera`,
        description: detail.plot || `Watch ${detail.title} on Vespera.`,
      };
    }
  } catch {
    // Fallback title
  }
  return { title: 'Watch Video — Vespera' };
}

export default async function WatchPage({ searchParams }: WatchPageProps) {
  const params = await searchParams;
  const videoUrl = params.url || '';
  const requestedEpisodeUrl = params.ep && isAllowedSourceUrl(params.ep) ? params.ep : null;

  let initialDetail: VideoDetail | null = null;
  let initialLinks: StreamLink[] = [];
  let initialEpisodeUrl: string | null = requestedEpisodeUrl;
  let initialError: string | null = null;

  if (!isAllowedSourceUrl(videoUrl)) {
    initialError = 'Invalid or missing video URL.';
  } else {
    try {
      initialDetail = await loadVideo(videoUrl);
      if (!initialDetail) {
        initialError = 'Video metadata could not be parsed.';
      } else {
        const targetLinkUrl =
          requestedEpisodeUrl || initialDetail.data || initialDetail.url;
        initialEpisodeUrl =
          requestedEpisodeUrl || initialDetail.activeEpisodeUrl || null;
        initialLinks = await loadLinks(targetLinkUrl);
      }
    } catch (err) {
      initialError =
        err instanceof Error ? err.message : 'Unable to load video stream from source.';
    }
  }

  return (
    <WatchPageClient
      videoUrl={videoUrl}
      initialDetail={initialDetail}
      initialLinks={initialLinks}
      initialEpisodeUrl={initialEpisodeUrl}
      initialError={initialError}
    />
  );
}
