'use client';

import { useCallback, useState } from 'react';
import { motion } from 'motion/react';
import { Award, Eye, Flame } from 'lucide-react';
import type { CatalogResponse, SourceId, VideoCardItem } from '@/lib/types';
import { SOURCE_OPTIONS, getCategoriesForSource } from '@/lib/categories';
import { useUserPreferences } from '@/lib/prefs';
import { finishTopProgress, startTopProgress } from '@/lib/progress';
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
      startTopProgress();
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
        finishTopProgress();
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
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--md-primary-text)]">
                Live Charts
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)]">
                Trending &amp; Top Charts
              </h1>
            </div>

            <div role="group" aria-label="Chart source" className="flex items-center gap-5 self-start sm:self-auto">
              {SOURCE_OPTIONS.map((opt) => {
                const active = source === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => loadChart(opt.id === 'brazzpw' ? 1 : 0, 1, opt.id)}
                    className={`relative pb-1.5 text-sm font-semibold transition-colors active:text-[#febc10] whitespace-nowrap cursor-pointer ${
                      active
                        ? 'text-[var(--md-on-surface)]'
                        : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                    }`}
                  >
                    <span>{opt.name}</span>
                    {active && (
                      <motion.span
                        layoutId="trending-source-underline"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--md-primary)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="no-scrollbar mt-4 flex items-center gap-5 overflow-x-auto border-b border-[var(--md-outline-variant)]/45">
            {chartTabs.map((tab) => {
              const Icon = CHART_ICONS[tab.index] || Flame;
              const active = categoryIndex === tab.index;
              return (
                <button
                  key={`${source}-${tab.index}`}
                  type="button"
                  onClick={() => loadChart(tab.index, 1, source)}
                  className={`relative inline-flex items-center gap-1.5 pb-2.5 pt-1 text-xs sm:text-sm font-medium transition-colors active:text-[#febc10] cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[var(--md-on-surface)] font-semibold'
                      : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-[var(--md-primary-text)]' : ''}`} aria-hidden="true" />
                  <span>{tab.name}</span>
                  {active && (
                    <motion.span
                      layoutId="trending-chart-underline"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--md-primary)]"
                    />
                  )}
                </button>
              );
            })}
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
          defaultPortrait={source === 'watchhentai' && (categoryIndex === 1 || categoryIndex === 2 || categoryIndex === 3)}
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
