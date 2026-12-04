import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCategoriesForSource } from '@/lib/categories';
import { getMainPage, getTopics, getTopicVideos } from '@/lib/scraper';
import { buildCollectionJsonLd, buildTopicHref, extractTopicSlug } from '@/lib/seo';
import type { CatalogResponse, TopicCatalogResponse, TopicItem, VideoCardItem } from '@/lib/types';
import MediaBrowserApp from '@/components/MediaBrowserApp';

export const revalidate = 300;

interface BrazzSlugPageProps {
  params: Promise<{ slug: string }>;
}

async function resolveBrazzSlug(slug: string): Promise<{
  kind: 'category' | 'topic';
  name: string;
  categoryIndex?: number;
  topic?: TopicItem;
  allTopics: TopicItem[];
} | null> {
  const clean = decodeURIComponent(slug).toLowerCase().trim();
  const topics = await getTopics('brazzpw').catch(() => [] as TopicItem[]);

  const cat = getCategoriesForSource('brazzpw').find((c) => c.slug === clean);
  if (cat) {
    return { kind: 'category', name: cat.name, categoryIndex: cat.index, allTopics: topics };
  }

  const matchedTopic = topics.find((t) => extractTopicSlug(t) === clean);
  if (matchedTopic) {
    return { kind: 'topic', name: matchedTopic.name, topic: matchedTopic, allTopics: topics };
  }

  return null;
}

export async function generateMetadata({ params }: BrazzSlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolveBrazzSlug(slug);
  if (!resolved) {
    return { title: 'Not Found — Vespera', robots: { index: false, follow: true } };
  }

  const label = resolved.name;
  const title = `${label} Adult Videos HD — BrazzPW | Vespera`;
  const description = `Watch ${label} HD adult videos and full-length clips on Vespera with fast adaptive HLS streaming.`;
  const canonical = `/brazz/${encodeURIComponent(slug)}`;

  return {
    title,
    description,
    keywords: [
      `${label.toLowerCase()} videos`,
      `${label.toLowerCase()} porn`,
      'brazzpw',
      'free hd adult videos',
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

export default async function BrazzSlugPage({ params }: BrazzSlugPageProps) {
  const { slug } = await params;
  const resolved = await resolveBrazzSlug(slug);
  if (!resolved) {
    notFound();
  }

  let initialCatalog: CatalogResponse | null = null;
  let initialTopicCatalog: TopicCatalogResponse | null = null;
  let initialTrending: VideoCardItem[] = [];
  let initialError: string | null = null;

  const [primaryRes, trendingRes] = await Promise.allSettled([
    resolved.kind === 'category'
      ? getMainPage(1, resolved.categoryIndex ?? 0, true, 'brazzpw')
      : getTopicVideos(resolved.topic!.url, resolved.topic!.name, 1),
    getMainPage(1, 1, false, 'brazzpw'),
  ]);

  if (primaryRes.status === 'fulfilled') {
    if (resolved.kind === 'category') {
      initialCatalog = primaryRes.value as CatalogResponse;
    } else {
      initialTopicCatalog = primaryRes.value as TopicCatalogResponse;
    }
  } else {
    initialError = 'Unable to load this BrazzPW category right now.';
  }

  if (trendingRes.status === 'fulfilled' && trendingRes.value) {
    initialTrending = trendingRes.value.items.slice(0, 16);
  }

  const activeItems = initialTopicCatalog?.items || initialCatalog?.items || [];
  const jsonLd = buildCollectionJsonLd({
    name: `${resolved.name} Adult Videos — Vespera`,
    path: `/brazz/${encodeURIComponent(slug)}`,
    description: `Watch ${resolved.name} HD adult videos on Vespera.`,
    breadcrumbName: resolved.name,
    parentName: 'BrazzPW Archive',
    parentPath: '/brazz',
    items: activeItems,
    topics: resolved.allTopics,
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
        initialTopics={resolved.allTopics}
        initialTopicCatalog={initialTopicCatalog}
        initialViewMode={resolved.kind === 'topic' ? 'topic' : 'browse'}
        initialError={initialError}
        seoFooterSlot={
          <section
            aria-label="More BrazzPW Categories"
            className="mx-auto max-w-[1440px] border-t border-[var(--md-outline-variant)]/45 px-4 py-8 sm:px-6 lg:px-8"
          >
            <h2 className="font-display text-base sm:text-lg font-bold text-[var(--md-on-surface)]">
              Explore BrazzPW Categories &amp; Tags
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href="/brazz"
                className="link-press-gold rounded-md bg-[var(--md-surface-container-low)] px-3 py-1.5 text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]"
              >
                All BrazzPW
              </Link>
              {getCategoriesForSource('brazzpw').map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/brazz/${cat.slug}`}
                  className="link-press-gold rounded-md bg-[var(--md-surface-container-low)] px-3 py-1.5 text-xs font-semibold text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container)]"
                >
                  {cat.name}
                </Link>
              ))}
              {resolved.allTopics.slice(0, 48).map((topic) => (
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
