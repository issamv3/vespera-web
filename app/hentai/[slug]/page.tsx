import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCategoriesForSource } from '@/lib/categories';
import { getMainPage, getTopics, getTopicVideos } from '@/lib/scraper';
import { buildCollectionJsonLd, buildTopicHref, extractTopicSlug } from '@/lib/seo';
import type { CatalogResponse, TopicCatalogResponse, TopicItem, VideoCardItem } from '@/lib/types';
import { WATCHHENTAI_GENRES } from '@/lib/watchhentai-parser';
import MediaBrowserApp from '@/components/MediaBrowserApp';

export const revalidate = 300;

interface HentaiSlugPageProps {
  params: Promise<{ slug: string }>;
}

function resolveHentaiSlug(slug: string): {
  kind: 'category' | 'genre';
  name: string;
  categoryIndex?: number;
  genre?: TopicItem;
} | null {
  const clean = decodeURIComponent(slug).toLowerCase().trim();
  const cat = getCategoriesForSource('watchhentai').find((c) => c.slug === clean);
  if (cat) {
    return { kind: 'category', name: cat.name, categoryIndex: cat.index };
  }
  const genre = WATCHHENTAI_GENRES.find((g) => extractTopicSlug(g) === clean);
  if (genre) {
    return { kind: 'genre', name: genre.name, genre };
  }
  return null;
}

export async function generateMetadata({ params }: HentaiSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolved = resolveHentaiSlug(slug);
  if (!resolved) {
    return { title: 'Not Found — Vespera', robots: { index: false, follow: true } };
  }

  const label = resolved.name;
  const title = `${label} Hentai — Watch HD Series & Episodes | Vespera`;
  const description = `Stream free ${label} hentai series and episodes in HD on Vespera with adaptive playback and direct MP4 downloads.`;
  const canonical = `/hentai/${encodeURIComponent(slug)}`;

  return {
    title,
    description,
    keywords: [
      `${label.toLowerCase()} hentai`,
      `watch ${label.toLowerCase()} hentai`,
      'hentai series',
      'uncensored hentai',
      'vespera',
    ],
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function HentaiSlugPage({ params }: HentaiSlugPageProps) {
  const { slug } = await params;
  const resolved = resolveHentaiSlug(slug);
  if (!resolved) {
    notFound();
  }

  let initialCatalog: CatalogResponse | null = null;
  let initialTopicCatalog: TopicCatalogResponse | null = null;
  let initialTrending: VideoCardItem[] = [];
  let initialTopics: TopicItem[] = WATCHHENTAI_GENRES;
  let initialError: string | null = null;

  const [primaryRes, seriesRes, topicsRes] = await Promise.allSettled([
    resolved.kind === 'category'
      ? getMainPage(1, resolved.categoryIndex ?? 0, true, 'watchhentai')
      : getTopicVideos(resolved.genre!.url, resolved.genre!.name, 1),
    getMainPage(1, 1, false, 'watchhentai'),
    getTopics('watchhentai'),
  ]);

  if (primaryRes.status === 'fulfilled') {
    if (resolved.kind === 'category') {
      initialCatalog = primaryRes.value as CatalogResponse;
    } else {
      initialTopicCatalog = primaryRes.value as TopicCatalogResponse;
    }
  } else {
    initialError = 'Unable to load this Hentai category right now.';
  }

  if (seriesRes.status === 'fulfilled' && seriesRes.value) {
    initialTrending = seriesRes.value.items.slice(0, 16);
  }

  if (topicsRes.status === 'fulfilled' && topicsRes.value.length > 0) {
    initialTopics = topicsRes.value;
  }

  const activeItems = initialTopicCatalog?.items || initialCatalog?.items || [];
  const jsonLd = buildCollectionJsonLd({
    name: `${resolved.name} Hentai — Vespera`,
    path: `/hentai/${encodeURIComponent(slug)}`,
    description: `Watch ${resolved.name} hentai series and episodes in HD on Vespera.`,
    breadcrumbName: resolved.name,
    parentName: 'Hentai Archive',
    parentPath: '/hentai',
    items: activeItems,
    topics: initialTopics,
    source: 'watchhentai',
  });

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
        initialTopicCatalog={initialTopicCatalog}
        initialViewMode={resolved.kind === 'genre' ? 'topic' : 'browse'}
        initialError={initialError}
        seoFooterSlot={
          <section
            aria-label="More Hentai Categories"
            className="mx-auto max-w-[1440px] border-t border-[var(--md-outline-variant)]/45 px-4 py-8 sm:px-6 lg:px-8"
          >
            <h2 className="font-display text-base sm:text-lg font-bold text-[var(--md-on-surface)]">
              Browse Hentai Categories &amp; Genres
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/hentai"
                className="link-press-gold rounded-md bg-[var(--md-surface-container-low)] px-3 py-1.5 text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]"
              >
                All Hentai
              </Link>
              {getCategoriesForSource('watchhentai').map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/hentai/${cat.slug}`}
                  className="link-press-gold rounded-md bg-[var(--md-surface-container-low)] px-3 py-1.5 text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]"
                >
                  {cat.name}
                </Link>
              ))}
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
