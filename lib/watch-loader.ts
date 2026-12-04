import type { Metadata } from 'next';
import { loadLinks, loadVideo } from '@/lib/scraper';
import type { StreamLink, VideoDetail } from '@/lib/types';
import {
  detectSourceFromUrl,
  encodeWatchPath,
  isAllowedSourceUrl,
  resolveWatchEpisodeParam,
} from '@/lib/url-safety';

export async function getWatchPageMetadata(videoUrl: string): Promise<Metadata> {
  if (!isAllowedSourceUrl(videoUrl)) {
    return {
      title: 'Watch Video — Vespera',
      robots: { index: false, follow: true },
    };
  }
  try {
    const detail = await loadVideo(videoUrl);
    if (detail?.title) {
      const pageTitle = `${detail.title} — ${detail.sourceName} | Vespera`;
      const pageDesc =
        detail.plot?.slice(0, 155) ||
        `Watch ${detail.title} in HD on Vespera (${detail.sourceName}) with adaptive HLS and direct MP4 streaming.`;
      const canonical = encodeWatchPath(detail.url);
      const poster = detail.posterUrl || detail.seriesPosterUrl;

      return {
        title: pageTitle,
        description: pageDesc,
        keywords: [
          ...detail.tags.slice(0, 10),
          ...detail.actors.slice(0, 5),
          detail.sourceName,
          detail.source === 'watchhentai' ? 'hentai' : 'adult video',
          'hd stream',
        ],
        alternates: {
          canonical,
        },
        openGraph: {
          title: pageTitle,
          description: pageDesc,
          url: canonical,
          type: 'video.other',
          images: poster
            ? [
                {
                  url: `/api/proxy/image?url=${encodeURIComponent(poster)}`,
                  alt: detail.title,
                },
              ]
            : undefined,
        },
        twitter: {
          card: 'summary_large_image',
          title: pageTitle,
          description: pageDesc,
        },
      };
    }
  } catch {
    // Fallback title
  }
  return { title: 'Watch Video — Vespera' };
}

export async function loadWatchPageData(
  videoUrl: string,
  epParam?: string | null
): Promise<{
  videoUrl: string;
  initialDetail: VideoDetail | null;
  initialLinks: StreamLink[];
  initialEpisodeUrl: string | null;
  initialError: string | null;
}> {
  const source = detectSourceFromUrl(videoUrl);
  const requestedEpisodeUrl = resolveWatchEpisodeParam(epParam, source);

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

  return {
    videoUrl,
    initialDetail,
    initialLinks,
    initialEpisodeUrl,
    initialError,
  };
}
