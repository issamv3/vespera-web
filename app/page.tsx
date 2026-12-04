import type { Metadata } from 'next';
import { getMainPage, getTopics, getTopicVideos, searchVideos } from '@/lib/scraper';
import type {
  CatalogResponse,
  SearchResponse,
  SourceId,
  TopicCatalogResponse,
  TopicItem,
  VideoCardItem,
} from '@/lib/types';
import { detectSourceFromUrl, isAllowedSourceUrl } from '@/lib/url-safety';
import MediaBrowserApp from '@/components/MediaBrowserApp';

export const dynamic = 'force-dynamic';

interface HomePageProps {
  searchParams: Promise<{
    source?: string;
    category?: string;
    page?: string;
    q?: string;
    view?: string;
    focus?: string;
    topicUrl?: string;
    topicName?: string;
  }>;
}

export async function generateMetadata({ searchParams }: HomePageProps): Promise<Metadata> {
  const params = await searchParams;
  const q = (params.q || '').trim();
  const topicName = (params.topicName || '').trim();
  const isWh = params.source === 'watchhentai' || (params.topicUrl || '').includes('watchhentai.net');

  if (q) {
    return {
      title: `${q} — Search Results | Vespera`,
      description: `Browse HD videos and series matching "${q}" on Vespera.`,
      robots: { index: false, follow: true },
    };
  }

  if (topicName) {
    const title = `${topicName} ${isWh ? 'Hentai' : 'HD Videos'} — Vespera`;
    const description = `Stream ${topicName} videos and series in HD on Vespera.`;
    return {
      title,
      description,
      openGraph: { title, description, type: 'website' },
      twitter: { card: 'summary_large_image', title, description },
    };
  }

  if (isWh) {
    return {
      title: 'WatchHentai Archive — HD Series & Uncensored Episodes | Vespera',
      description:
        'Browse recent hentai episodes, series, uncensored releases, and 3D animation on Vespera.',
      alternates: { canonical: '/hentai' },
    };
  }

  return {
    alternates: { canonical: '/' },
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const parsedCategory = parseInt(params.category || '0', 10);
  const categoryIndex =
    !Number.isNaN(parsedCategory) && parsedCategory >= 0 && parsedCategory <= 3
      ? parsedCategory
      : 0;
  const parsedPage = parseInt(params.page || '1', 10);
  const page = !Number.isNaN(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const query = (params.q || '').trim();
  const topicUrl = (params.topicUrl || '').trim();
  const topicName = (params.topicName || 'Topic').trim();
  const hasTopic = Boolean(topicUrl && isAllowedSourceUrl(topicUrl));

  const topicSource = hasTopic ? detectSourceFromUrl(topicUrl) : null;
  const requestedSource: SourceId =
    topicSource || (params.source === 'watchhentai' ? 'watchhentai' : 'brazzpw');

  const viewMode =
    params.view === 'watchlist'
      ? 'watchlist'
      : params.view === 'history'
      ? 'history'
      : query
      ? 'search'
      : hasTopic
      ? 'topic'
      : 'browse';
  const focusSearch = params.focus === 'search';

  let initialCatalog: CatalogResponse | null = null;
  let initialSearch: SearchResponse | null = null;
  let initialTopicCatalog: TopicCatalogResponse | null = null;
  let initialTrending: VideoCardItem[] = [];
  let initialTopics: TopicItem[] = [];
  let initialError: string | null = null;

  const [catalogRes, trendingRes, topicsRes, searchRes, topicRes] = await Promise.allSettled([
    getMainPage(page, categoryIndex, true, requestedSource),
    getMainPage(1, 1, false, requestedSource),
    getTopics(requestedSource),
    query ? searchVideos(query, page, requestedSource) : Promise.resolve(null),
    hasTopic ? getTopicVideos(topicUrl, topicName, page) : Promise.resolve(null),
  ]);

  if (catalogRes.status === 'fulfilled') {
    initialCatalog = catalogRes.value;
  } else if (!query && !hasTopic) {
    initialError =
      catalogRes.reason instanceof Error
        ? catalogRes.reason.message
        : 'Unable to fetch initial video catalog';
  }

  if (trendingRes.status === 'fulfilled' && trendingRes.value) {
    initialTrending = trendingRes.value.items.slice(0, 16);
  }

  if (topicsRes.status === 'fulfilled') {
    initialTopics = topicsRes.value;
  }

  if (query) {
    if (searchRes.status === 'fulfilled' && searchRes.value) {
      initialSearch = searchRes.value;
    } else if (searchRes.status === 'rejected') {
      initialError =
        searchRes.reason instanceof Error ? searchRes.reason.message : 'Search failed';
    }
  } else if (hasTopic) {
    if (topicRes.status === 'fulfilled' && topicRes.value) {
      initialTopicCatalog = topicRes.value;
    } else if (topicRes.status === 'rejected') {
      initialError =
        topicRes.reason instanceof Error ? topicRes.reason.message : 'Topic load failed';
    }
  }

  return (
    <MediaBrowserApp
      initialSource={requestedSource}
      initialCatalog={initialCatalog}
      initialTrending={initialTrending}
      initialTopics={initialTopics}
      initialSearch={initialSearch}
      initialTopicCatalog={initialTopicCatalog}
      initialViewMode={viewMode}
      initialFocusSearch={focusSearch}
      initialError={initialError}
    />
  );
}
