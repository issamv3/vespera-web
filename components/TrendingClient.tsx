'use client';

import { useCallback, useState } from 'react';
import { Award, Eye, Flame } from 'lucide-react';
import type { CatalogResponse, SourceId, VideoCardItem } from '@/lib/types';
import { SOURCE_OPTIONS, getCategoriesForSource } from '@/lib/categories';
import { useUserPreferences } from '@/lib/prefs';
import TopAppBar from './TopAppBar';
import VideoGrid from './VideoGrid';
import PaginationBar from './PaginationBar';
import SiteFooter from './SiteFooter';

interface TrendingClientProps {
  initialCatalog: CatalogResponse | null;
  initialError: string | null;
}

const CHART_ICONS = [Flame, Flame, Award, Eye];

export default function TrendingClient({
  initialCatalog,
  initialError,
}: TrendingClientProps) {
  const { watchlist, watchlistUrls, historyByUrl, toggleSave } = useUserPreferences();

  const [source, setSource] = useState<SourceId>(initialCatalog?.source ?? 'brazzpw');
  const [categoryIndex, setCategoryIndex] = useState(initialCatalog?.categoryIndex ?? 1);
  const [page, setPage] = useState(initialCatalog?.page ?? 1);
  const [totalPages, setTotalPages] = useState(initialCatalog?.totalPages ?? 1);
  const [items, setItems] = useState<VideoCardItem[]>(initialCatalog?.items ?? []);
  const [hasNext, setHasNext] = useState(initialCatalog?.hasNext ?? false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const loadChart = useCallback(
    async (catIdx: number, targetPage: number, targetSource: SourceId = source) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/catalog?category=${catIdx}&page=${targetPage}&source=${encodeURIComponent(
            targetSource
          )}`
        );
        if (!res.ok) throw new Error('Failed to load chart feed');
        const data = (await res.json()) as CatalogResponse;
        setSource(targetSource);
        setCategoryIndex(catIdx);
        setPage(targetPage);
        setTotalPages(data.totalPages || targetPage);
        setItems(data.items);
        setHasNext(data.hasNext);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load chart feed');
      } finally {
        setLoading(false);
      }
    },
    [source]
  );

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1) return;
    loadChart(categoryIndex, nextPage, source);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const categories = getCategoriesForSource(source);
  const chartTabs = source === 'brazzpw' ? categories.slice(1) : categories;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      <TopAppBar watchlistCount={watchlist.length} />

      <main className="flex-1">
        <section className="mx-auto max-w-[1440px] px-4 pt-6 pb-5 sm:px-6 lg:px-8">
          <div className="rounded-xl bg-[var(--md-surface-container-low)] p-5 sm:p-6 border border-[var(--md-outline-variant)]/55">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-[var(--md-primary-text)]">
                  Live Charts
                </p>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)]">
                  Trending &amp; Top Charts
                </h1>
              </div>

              <div
                role="group"
                aria-label="Chart source"
                className="inline-flex h-10 self-start items-center rounded-lg bg-[var(--md-surface-container)] p-1 border border-[var(--md-outline-variant)]/60"
              >
                {SOURCE_OPTIONS.map((opt) => {
                  const active = source === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => loadChart(opt.id === 'brazzpw' ? 1 : 0, 1, opt.id)}
                      className={`h-8 rounded-md px-3.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                          : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                      }`}
                    >
                      {opt.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {chartTabs.map((tab) => {
                const Icon = CHART_ICONS[tab.index] || Flame;
                const active = categoryIndex === tab.index;
                return (
                  <button
                    key={`${source}-${tab.index}`}
                    type="button"
                    onClick={() => loadChart(tab.index, 1, source)}
                    className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)] font-semibold'
                        : 'bg-[var(--md-surface-container)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] border border-[var(--md-outline-variant)]/55'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{tab.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <VideoGrid
          items={items}
          loading={loading}
          error={error}
          viewMode="browse"
          searchQuery=""
          watchlistUrls={watchlistUrls}
          historyByUrl={historyByUrl}
          onToggleSave={toggleSave}
          onRetry={() => loadChart(categoryIndex, page, source)}
          onBrowseCatalog={() => loadChart(source === 'brazzpw' ? 1 : 0, 1, source)}
        />

        {!error && items.length > 0 && (
          <PaginationBar
            page={page}
            totalPages={totalPages}
            hasNext={hasNext}
            loading={loading}
            onPageChange={handlePageChange}
          />
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
