import type { Metadata } from 'next';
import Link from 'next/link';
import { getMainPage, getTopics } from '@/lib/scraper';
import { buildHentaiCollectionJsonLd, buildTopicHref } from '@/lib/seo';
import type { CatalogResponse, TopicItem, VideoCardItem } from '@/lib/types';
import { WATCHHENTAI_GENRES } from '@/lib/watchhentai-parser';
import MediaBrowserApp from '@/components/MediaBrowserApp';

// Statically cached ISR page (revalidated every 5 minutes) for strong search engine indexing
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Watch Hentai Series & Uncensored Episodes HD | Vespera',
  description:
    'Stream free HD hentai series, uncensored anime episodes, and 3D hentai animation with instant episode switching, direct MP4 playback, and 25+ curated genres on Vespera.',
  keywords: [
    'hentai',
    'watch hentai',
    'hentai series',
    'uncensored hentai',
    '3d hentai',
    'hentai episodes',
    'hentai streaming',
    'subbed hentai',
    'dubbed hentai',
    'vespera hentai',
  ],
  alternates: {
    canonical: '/hentai',
  },
  openGraph: {
    title: 'Watch Hentai Series & Uncensored Episodes HD | Vespera',
    description:
      'Stream free HD hentai series, uncensored anime episodes, and 3D hentai animation on Vespera.',
    url: '/hentai',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Watch Hentai Series & Uncensored Episodes HD | Vespera',
    description:
      'Stream free HD hentai series, uncensored anime episodes, and 3D hentai animation on Vespera.',
  },
};

export default async function HentaiIndexPage() {
  let initialCatalog: CatalogResponse | null = null;
  let initialTrending: VideoCardItem[] = [];
  let initialTopics: TopicItem[] = WATCHHENTAI_GENRES;
  let initialError: string | null = null;

  const [catalogRes, seriesRes, topicsRes] = await Promise.allSettled([
    getMainPage(1, 0, true, 'watchhentai'),
    getMainPage(1, 1, false, 'watchhentai'),
    getTopics('watchhentai'),
  ]);

  if (catalogRes.status === 'fulfilled') {
    initialCatalog = catalogRes.value;
  } else {
    initialError = 'Unable to reach WatchHentai catalog at the moment.';
  }

  if (seriesRes.status === 'fulfilled' && seriesRes.value) {
    initialTrending = seriesRes.value.items.slice(0, 16);
  }

  if (topicsRes.status === 'fulfilled' && topicsRes.value.length > 0) {
    initialTopics = topicsRes.value;
  }

  const allIndexedItems = [
    ...(initialTrending || []),
    ...(initialCatalog?.items || []),
  ];
  const jsonLd = buildHentaiCollectionJsonLd(allIndexedItems, initialTopics);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <MediaBrowserApp
        initialSource="watchhentai"
        initialCatalog={initialCatalog}
        initialTrending={initialTrending}
        initialTopics={initialTopics}
        initialViewMode="browse"
        initialError={initialError}
        seoFooterSlot={
          <section
            aria-label="Hentai Archive Directory"
            className="mx-auto max-w-[1440px] border-t border-[var(--md-outline-variant)]/45 px-4 py-8 sm:px-6 lg:px-8"
          >
            <div className="max-w-3xl">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--md-on-surface)]">
                Hentai Streaming Archive &amp; Genre Index
              </h2>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
                Browse complete hentai anime series, uncensored episodes, and 3D releases indexed for fast adaptive playback and direct MP4 streaming. Select any genre below to filter the archive immediately.
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/hentai/series"
                className="link-press-gold rounded-md bg-[var(--md-surface-container-low)] px-3 py-1.5 text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]"
              >
                All Hentai Series
              </Link>
              <Link
                href="/hentai/uncensored"
                className="link-press-gold rounded-md bg-[var(--md-surface-container-low)] px-3 py-1.5 text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]"
              >
                Uncensored Hentai
              </Link>
              <Link
                href="/hentai/3d"
                className="link-press-gold rounded-md bg-[var(--md-surface-container-low)] px-3 py-1.5 text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]"
              >
                3D Hentai
              </Link>
              {initialTopics.map((genre) => (
                <Link
                  key={genre.url}
                  href={buildTopicHref(genre, 'watchhentai')}
                  className="link-press-gold rounded-md bg-[var(--md-surface-container-low)] px-3 py-1.5 text-xs text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]"
                >
                  {genre.name}
                </Link>
              ))}
            </div>
          </section>
        }
      />
    </>
  );
}
