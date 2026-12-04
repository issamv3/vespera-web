'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Clapperboard, Flame, History } from 'lucide-react';
import type {
  CatalogResponse,
  SearchResponse,
  SourceId,
  TopicCatalogResponse,
  TopicItem,
  VideoCardItem,
} from '@/lib/types';
import { useUserPreferences } from '@/lib/prefs';
import { finishTopProgress, startTopProgress } from '@/lib/progress';
import { normalizeVideoKey } from '@/lib/url-safety';
import { isSeriesCardItem } from '@/lib/utils';
import TopAppBar from './TopAppBar';
import HeroSearchDock from './HeroSearchDock';
import TopicExplorerBar from './TopicExplorerBar';
import HorizontalShelf from './HorizontalShelf';
import WorkspaceToolbar from './WorkspaceToolbar';
import VideoCard from './VideoCard';
import VideoGrid from './VideoGrid';
import PaginationBar from './PaginationBar';
import SiteFooter from './SiteFooter';

interface MediaBrowserAppProps {
  initialSource?: SourceId;
  initialCatalog: CatalogResponse | null;
  initialTrending: VideoCardItem[];
  initialTopics: TopicItem[];
  initialSearch?: SearchResponse | null;
  initialTopicCatalog?: TopicCatalogResponse | null;
  initialViewMode?: 'browse' | 'search' | 'topic' | 'watchlist' | 'history';
  initialFocusSearch?: boolean;
  initialError: string | null;
  seoFooterSlot?: React.ReactNode;
}

export default function MediaBrowserApp({
  initialSource = 'brazzpw',
  initialCatalog,
  initialTrending,
  initialTopics,
  initialSearch = null,
  initialTopicCatalog = null,
  initialViewMode = 'browse',
  initialFocusSearch = false,
  initialError,
  seoFooterSlot,
}: MediaBrowserAppProps) {
  const {
    watchlist,
    watchlistUrls,
    history,
    historyByUrl,
    getProgressForUrl,
    toggleSave,
    clearHistory,
    setPreferredSource,
  } = useUserPreferences();

  const [source, setSource] = useState<SourceId>(
    initialTopicCatalog?.source ??
      initialSearch?.source ??
      initialCatalog?.source ??
      initialSource
  );
  const [topics, setTopics] = useState<TopicItem[]>(initialTopics);
  const [trendingItems, setTrendingItems] = useState<VideoCardItem[]>(initialTrending);
  const [viewMode, setViewMode] = useState<'browse' | 'search' | 'topic' | 'watchlist' | 'history'>(
    initialSearch
      ? 'search'
      : initialTopicCatalog
      ? 'topic'
      : initialViewMode
  );
  const [categoryIndex, setCategoryIndex] = useState<number>(initialCatalog?.categoryIndex ?? 0);
  const [page, setPage] = useState<number>(
    initialSearch?.page ?? initialTopicCatalog?.page ?? initialCatalog?.page ?? 1
  );
  const [totalPages, setTotalPages] = useState<number>(
    initialSearch?.totalPages ?? initialTopicCatalog?.totalPages ?? initialCatalog?.totalPages ?? 1
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch?.query ?? '');
  const [searchOpen, setSearchOpen] = useState<boolean>(
    Boolean(initialFocusSearch || initialSearch?.query)
  );
  const [topicsOpen, setTopicsOpen] = useState<boolean>(Boolean(initialTopicCatalog));
  const [activeTopic, setActiveTopic] = useState<TopicItem | null>(
    initialTopicCatalog
      ? {
          name: initialTopicCatalog.name,
          url: initialTopicCatalog.topicUrl,
          source: initialTopicCatalog.source,
        }
      : null
  );

  const [items, setItems] = useState<VideoCardItem[]>(
    initialSearch?.items ?? initialTopicCatalog?.items ?? initialCatalog?.items ?? []
  );
  const [hasNext, setHasNext] = useState<boolean>(
    initialSearch?.hasNext ?? initialTopicCatalog?.hasNext ?? initialCatalog?.hasNext ?? false
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(initialError);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialFocusSearch) {
      searchInputRef.current?.focus();
    }
  }, [initialFocusSearch]);

  const loadCatalog = useCallback(
    async (catIdx: number, targetPage: number, targetSource: SourceId = source) => {
      setLoading(true);
      setError(null);
      startTopProgress();
      try {
        const res = await fetch(
          `/api/catalog?category=${catIdx}&page=${targetPage}&source=${encodeURIComponent(
            targetSource
          )}`
        );
        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errBody.error || 'Failed to load category');
        }
        const data = (await res.json()) as CatalogResponse;
        setItems(data.items);
        setHasNext(data.hasNext);
        setTotalPages(data.totalPages || targetPage);
        setCategoryIndex(catIdx);
        setPage(targetPage);
        setActiveTopic(null);
        setViewMode('browse');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to reach catalog service');
      } finally {
        setLoading(false);
        finishTopProgress();
      }
    },
    [source]
  );

  const handleSelectSource = useCallback(
    async (nextSource: SourceId) => {
      if (nextSource === source && viewMode === 'browse') return;
      setSource(nextSource);
      setPreferredSource(nextSource);
      setSearchQuery('');
      setActiveTopic(null);
      loadCatalog(0, 1, nextSource);
      try {
        const [tRes, shelfRes] = await Promise.all([
          fetch(`/api/topic?source=${encodeURIComponent(nextSource)}`),
          fetch(`/api/catalog?category=1&page=1&source=${encodeURIComponent(nextSource)}&shelf=1`),
        ]);
        if (tRes.ok) {
          const payload = (await tRes.json()) as { topics?: TopicItem[] };
          if (Array.isArray(payload.topics)) {
            setTopics(payload.topics);
          }
        }
        if (shelfRes.ok) {
          const shelfData = (await shelfRes.json()) as CatalogResponse;
          if (Array.isArray(shelfData.items)) {
            setTrendingItems(shelfData.items.slice(0, 16));
          }
        }
      } catch {
        // Keep existing topics/shelf if refresh fails
      }
    },
    [source, viewMode, setPreferredSource, loadCatalog]
  );

  const runSearch = useCallback(
    async (query: string, targetPage: number = 1, targetSource: SourceId = source) => {
      const clean = query.trim();
      if (!clean) return;
      setLoading(true);
      setError(null);
      startTopProgress();
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(clean)}&page=${targetPage}&source=${encodeURIComponent(
            targetSource
          )}`
        );
        if (!res.ok) {
          const errBody = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errBody.error || 'Search request failed');
        }
        const data = (await res.json()) as SearchResponse;
        setItems(data.items);
        setHasNext(data.hasNext);
        setTotalPages(data.totalPages || targetPage);
        setSearchQuery(clean);
        setPage(targetPage);
        setActiveTopic(null);
        setViewMode('search');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to execute search');
      } finally {
        setLoading(false);
        finishTopProgress();
      }
    },
    [source]
  );

  const loadTopic = useCallback(async (topic: TopicItem, targetPage: number = 1) => {
    setLoading(true);
    setError(null);
    startTopProgress();
    try {
      const res = await fetch(
        `/api/topic?url=${encodeURIComponent(topic.url)}&name=${encodeURIComponent(
          topic.name
        )}&page=${targetPage}`
      );
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'Failed to load topic');
      }
      const data = (await res.json()) as TopicCatalogResponse;
      setItems(data.items);
      setHasNext(data.hasNext);
      setTotalPages(data.totalPages || targetPage);
      setActiveTopic(topic);
      setPage(targetPage);
      setSearchQuery('');
      setViewMode('topic');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load topic videos');
    } finally {
      setLoading(false);
      finishTopProgress();
    }
  }, []);

  const handleSelectCategory = (idx: number) => {
    setSearchQuery('');
    setActiveTopic(null);
    loadCatalog(idx, 1, source);
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1) return;
    if (viewMode === 'search' && searchQuery) {
      runSearch(searchQuery, nextPage, source);
    } else if (viewMode === 'topic' && activeTopic) {
      loadTopic(activeTopic, nextPage);
    } else if (viewMode === 'browse') {
      loadCatalog(categoryIndex, nextPage, source);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSearch = () => {
    setSearchOpen((prev) => {
      const next = !prev;
      if (next) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return next;
    });
  };

  const historyItems = useMemo(() => history.map((entry) => entry.item), [history]);
  const historyVideos = useMemo(
    () => history.filter((entry) => !isSeriesCardItem(entry.item)),
    [history]
  );
  const historySeries = useMemo(
    () => history.filter((entry) => isSeriesCardItem(entry.item)),
    [history]
  );

  const displayedItems =
    viewMode === 'watchlist' ? watchlist : viewMode === 'history' ? historyItems : items;

  const seriesShelfItems = useMemo(
    () => trendingItems.filter(isSeriesCardItem),
    [trendingItems]
  );
  const videoTrendingShelfItems = useMemo(
    () => trendingItems.filter((it) => !isSeriesCardItem(it)),
    [trendingItems]
  );
  const activeShelfItems =
    source === 'watchhentai' ? seriesShelfItems : videoTrendingShelfItems;

  const featuredItem =
    source === 'watchhentai'
      ? items.find((it) => !isSeriesCardItem(it)) || items[0] || trendingItems[0] || null
      : trendingItems[0] || items[0] || initialCatalog?.items[0] || null;

  const showTrendingSection =
    viewMode === 'browse' &&
    categoryIndex === 0 &&
    page === 1 &&
    activeShelfItems.length > 0;

  const showContinueWatching =
    viewMode === 'browse' && page === 1 && (historyVideos.length > 0 || historySeries.length > 0);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      <TopAppBar
        watchlistCount={watchlist.length}
        searchOpen={searchOpen}
        onFocusSearch={handleToggleSearch}
        onGoHome={() => {
          setSearchQuery('');
          setSearchOpen(false);
          setActiveTopic(null);
          loadCatalog(0, 1, source);
        }}
      />

      <main className="flex-1">
        <HeroSearchDock
          searchInputRef={searchInputRef}
          searchOpen={searchOpen}
          onCloseSearch={() => setSearchOpen(false)}
          activeSource={source}
          activeQuery={searchQuery}
          featuredItem={featuredItem}
          featuredProgress={featuredItem ? getProgressForUrl(featuredItem.url) : 0}
          featuredSaved={featuredItem ? watchlistUrls.has(normalizeVideoKey(featuredItem.url)) : false}
          topicsCount={topics.length}
          topicsOpen={topicsOpen}
          onToggleTopics={() => setTopicsOpen((prev) => !prev)}
          onSelectSource={handleSelectSource}
          onSubmitSearch={(q) => runSearch(q, 1, source)}
          onClearSearch={() => {
            setSearchQuery('');
            setSearchOpen(false);
            loadCatalog(categoryIndex, 1, source);
          }}
          onToggleSaveFeatured={toggleSave}
        />

        <TopicExplorerBar
          topics={topics}
          activeTopicUrl={viewMode === 'topic' ? activeTopic?.url || null : null}
          isOpen={topicsOpen}
          onSelectTopic={(topic) => loadTopic(topic, 1)}
        />

        {showContinueWatching && historyVideos.length > 0 && (
          <HorizontalShelf
            ariaLabel="Continue watching videos"
            icon={<History className="h-4 w-4 text-[var(--md-primary-text)] shrink-0" aria-hidden="true" />}
            title="Continue Watching"
            actions={
              <div className="flex items-center gap-3">
                <Link
                  href="/watchlist?tab=history"
                  className="link-press-gold text-xs font-semibold text-[var(--md-primary-text)] hover:underline whitespace-nowrap"
                >
                  View all ({history.length})
                </Link>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="link-press-gold text-xs font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] cursor-pointer whitespace-nowrap"
                >
                  Clear
                </button>
              </div>
            }
          >
            {historyVideos.slice(0, 12).map((entry) => {
              const key = normalizeVideoKey(entry.item.url);
              return (
                <div
                  key={`history-${key}`}
                  className="w-[74vw] max-w-[300px] sm:w-[280px] lg:w-[296px] shrink-0 snap-start"
                >
                  <VideoCard
                    item={entry.item}
                    isSaved={watchlistUrls.has(key)}
                    watchProgress={entry.progress}
                    resumeEpisodeUrl={entry.episodeUrl || null}
                    onToggleSave={toggleSave}
                  />
                </div>
              );
            })}
          </HorizontalShelf>
        )}

        {showContinueWatching && historySeries.length > 0 && (
          <HorizontalShelf
            ariaLabel="Continue watching series"
            icon={<Clapperboard className="h-4 w-4 text-[var(--md-primary-text)] shrink-0" aria-hidden="true" />}
            title="Continue Watching · Series"
            actions={
              historyVideos.length === 0 ? (
                <div className="flex items-center gap-3">
                  <Link
                    href="/watchlist?tab=history"
                    className="link-press-gold text-xs font-semibold text-[var(--md-primary-text)] hover:underline whitespace-nowrap"
                  >
                    View all ({history.length})
                  </Link>
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="link-press-gold text-xs font-medium text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] cursor-pointer whitespace-nowrap"
                  >
                    Clear
                  </button>
                </div>
              ) : undefined
            }
          >
            {historySeries.slice(0, 12).map((entry) => {
              const key = normalizeVideoKey(entry.item.url);
              return (
                <div
                  key={`history-series-${key}`}
                  className="w-[33vw] max-w-[132px] sm:w-[132px] md:w-[138px] lg:w-[144px] shrink-0 snap-start"
                >
                  <VideoCard
                    item={entry.item}
                    isSaved={watchlistUrls.has(key)}
                    watchProgress={entry.progress}
                    resumeEpisodeUrl={entry.episodeUrl || null}
                    onToggleSave={toggleSave}
                  />
                </div>
              );
            })}
          </HorizontalShelf>
        )}

        {showTrendingSection && (
          <HorizontalShelf
            ariaLabel={source === 'watchhentai' ? 'Hentai Series' : 'Being watched right now'}
            icon={
              source === 'watchhentai' ? (
                <Clapperboard className="h-4 w-4 text-[var(--md-primary-text)] shrink-0" aria-hidden="true" />
              ) : (
                <Flame className="h-4 w-4 text-[var(--md-primary-text)] shrink-0" aria-hidden="true" />
              )
            }
            title={source === 'watchhentai' ? 'Hentai Series' : 'Being Watched Right Now'}
            actions={
              source === 'watchhentai' ? (
                <button
                  type="button"
                  onClick={() => handleSelectCategory(1)}
                  className="link-press-gold text-xs font-semibold text-[var(--md-primary-text)] hover:underline whitespace-nowrap cursor-pointer"
                >
                  All series
                </button>
              ) : (
                <Link
                  href="/trending"
                  className="link-press-gold text-xs font-semibold text-[var(--md-primary-text)] hover:underline whitespace-nowrap"
                >
                  Explore charts
                </Link>
              )
            }
          >
            {activeShelfItems.slice(0, 16).map((item) => {
              const key = normalizeVideoKey(item.url);
              const hist = historyByUrl.get(key);
              const isSeries = isSeriesCardItem(item);
              return (
                <div
                  key={`trending-${item.url}`}
                  className={
                    isSeries
                      ? 'w-[33vw] max-w-[132px] sm:w-[132px] md:w-[138px] lg:w-[144px] shrink-0 snap-start'
                      : 'w-[74vw] max-w-[300px] sm:w-[280px] lg:w-[296px] shrink-0 snap-start'
                  }
                >
                  <VideoCard
                    item={item}
                    isSaved={watchlistUrls.has(key)}
                    watchProgress={hist?.progress || 0}
                    resumeEpisodeUrl={hist?.episodeUrl || null}
                    onToggleSave={toggleSave}
                  />
                </div>
              );
            })}
          </HorizontalShelf>
        )}

        <WorkspaceToolbar
          activeSource={source}
          activeCategory={categoryIndex}
          viewMode={viewMode}
          searchQuery={searchQuery}
          activeTopicName={activeTopic?.name || ''}
          itemCount={displayedItems.length}
          onSelectCategory={handleSelectCategory}
          onClearFilter={() => {
            setSearchQuery('');
            setActiveTopic(null);
            loadCatalog(categoryIndex, 1, source);
          }}
        />

        <VideoGrid
          items={displayedItems}
          loading={loading}
          error={viewMode === 'watchlist' || viewMode === 'history' ? null : error}
          viewMode={viewMode}
          searchQuery={searchQuery}
          watchlistUrls={watchlistUrls}
          historyByUrl={historyByUrl}
          defaultPortrait={
            source === 'watchhentai' &&
            ((viewMode === 'browse' && (categoryIndex === 1 || categoryIndex === 2 || categoryIndex === 3)) ||
              viewMode === 'topic')
          }
          onToggleSave={toggleSave}
          onRetry={() => {
            if (viewMode === 'search' && searchQuery) {
              runSearch(searchQuery, page, source);
            } else if (viewMode === 'topic' && activeTopic) {
              loadTopic(activeTopic, page);
            } else {
              loadCatalog(categoryIndex, page, source);
            }
          }}
          onBrowseCatalog={() => {
            setSearchQuery('');
            setSearchOpen(false);
            setActiveTopic(null);
            loadCatalog(0, 1, source);
          }}
        />

        {viewMode !== 'watchlist' &&
          viewMode !== 'history' &&
          !error &&
          displayedItems.length > 0 && (
            <PaginationBar
              page={page}
              totalPages={totalPages}
              hasNext={hasNext}
              loading={loading}
              onPageChange={handlePageChange}
            />
          )}

        {seoFooterSlot}
      </main>

      <SiteFooter />
    </div>
  );
}
