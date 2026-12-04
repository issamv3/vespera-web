import type { Metadata } from 'next';
import Link from 'next/link';
import { getCategoriesForSource } from '@/lib/categories';
import { getMainPage, getTopics } from '@/lib/scraper';
import { buildCollectionJsonLd, buildTopicHref } from '@/lib/seo';
import type { CatalogResponse, TopicItem, VideoCardItem } from '@/lib/types';
import MediaBrowserApp from '@/components/MediaBrowserApp';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'BrazzPW HD Adult Videos & Top Categories | Vespera',
  description:
    'Stream newest, trending, top-rated, and most-viewed HD adult videos across curated categories and tags on Vespera.',
  keywords: [
    'brazzpw',
    'free hd adult videos',
    'top rated adult videos',
    'most viewed adult clips',
    'hls adult stream',
    'vespera',
  ],
  alternates: {
    canonical: '/brazz',
  },
  openGraph: {
    title: 'BrazzPW HD Adult Videos & Top Categories | Vespera',
    description:
      'Stream newest, trending, top-rated, and most-viewed HD adult videos across curated categories on Vespera.',
    url: '/brazz',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BrazzPW HD Adult Videos & Top Categories | Vespera',
    description:
      'Stream newest, trending, top-rated, and most-viewed HD adult videos across curated categories on Vespera.',
  },
};

export default async function BrazzIndexPage() {
  let initialCatalog: CatalogResponse | null = null;
  let initialTrending: VideoCardItem[] = [];
  let initialTopics: TopicItem[] = [];
  let initialError: string | null = null;

  const [catalogRes, trendingRes, topicsRes] = await Promise.allSettled([
    getMainPage(1, 0, true, 'brazzpw'),
    getMainPage(1, 1, false, 'brazzpw'),
    getTopics('brazzpw'),
  ]);

  if (catalogRes.status === 'fulfilled') {
    initialCatalog = catalogRes.value;
  } else {
    initialError = 'Unable to load BrazzPW catalog right now.';
  }

  if (trendingRes.status === 'fulfilled' && trendingRes.value) {
    initialTrending = trendingRes.value.items.slice(0, 16);
  }

  if (topicsRes.status === 'fulfilled') {
    initialTopics = topicsRes.value;
  }

  const jsonLd = buildCollectionJsonLd({
    name: 'BrazzPW HD Adult Videos & Top Categories | Vespera',
    path: '/brazz',
    description:
      'Stream newest, trending, top-rated, and most-viewed HD adult videos across curated categories and tags on Vespera.',
    breadcrumbName: 'BrazzPW Archive',
    items: initialCatalog?.items || [],
    topics: initialTopics,
    source: 'brazzpw',
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <MediaBrowserApp
        initialSource="brazzpw"
        initialCatalog={initialCatalog}
        initialTrending={initialTrending}
        initialTopics={initialTopics}
        initialViewMode="browse"
        initialError={initialError}
        seoFooterSlot={
          <section
            aria-label="BrazzPW Category Directory"
            className="mx-auto max-w-[1440px] border-t border-[var(--md-outline-variant)]/45 px-4 py-8 sm:px-6 lg:px-8"
          >
            <div className="max-w-3xl">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--md-on-surface)]">
                BrazzPW Streaming Categories &amp; Tags
              </h2>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
                Explore newest uploads, top-rated releases, and curated adult categories indexed for fast adaptive HLS playback.
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {getCategoriesForSource('brazzpw').map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/brazz/${cat.slug}`}
                  className="link-press-gold rounded-md bg-[var(--md-surface-container-low)] px-3 py-1.5 text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]"
                >
                  {cat.name}
                </Link>
              ))}
              {initialTopics.slice(0, 48).map((topic) => (
                <Link
                  key={topic.url}
                  href={buildTopicHref(topic, 'brazzpw')}
                  className="link-press-gold rounded-md bg-[var(--md-surface-container-low)] px-3 py-1.5 text-xs text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)]"
                >
                  {topic.name}
                </Link>
              ))}
            </div>
          </section>
        }
      />
    </>
  );
}
