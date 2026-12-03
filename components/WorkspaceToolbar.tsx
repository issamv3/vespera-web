'use client';

import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  History,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { getCategoriesForSource } from '@/lib/categories';
import type { SourceId } from '@/lib/types';

interface WorkspaceToolbarProps {
  activeSource: SourceId;
  activeCategory: number;
  viewMode: 'browse' | 'search' | 'topic' | 'watchlist' | 'history';
  searchQuery: string;
  activeTopicName: string;
  page: number;
  totalPages: number;
  hasNext: boolean;
  itemCount: number;
  watchlistCount: number;
  historyCount: number;
  theme: 'dark' | 'light';
  loading: boolean;
  onSelectCategory: (index: number) => void;
  onOpenWatchlist: () => void;
  onOpenHistory: () => void;
  onClearFilter: () => void;
  onPageChange: (nextPage: number) => void;
  onToggleTheme: () => void;
  onRefresh: () => void;
}

export default function WorkspaceToolbar({
  activeSource,
  activeCategory,
  viewMode,
  searchQuery,
  activeTopicName,
  page,
  totalPages,
  hasNext,
  itemCount,
  watchlistCount,
  historyCount,
  theme,
  loading,
  onSelectCategory,
  onOpenWatchlist,
  onOpenHistory,
  onClearFilter,
  onPageChange,
  onToggleTheme,
  onRefresh,
}: WorkspaceToolbarProps) {
  const categories = getCategoriesForSource(activeSource);

  const activeHeading =
    viewMode === 'search'
      ? `Results for "${searchQuery}"`
      : viewMode === 'topic'
      ? `Topic: ${activeTopicName}`
      : viewMode === 'watchlist'
      ? 'Saved Watchlist'
      : viewMode === 'history'
      ? 'Watch History'
      : categories[activeCategory]?.name || categories[0]?.name || 'Catalog';

  const isPagedFeed = viewMode !== 'watchlist' && viewMode !== 'history';

  return (
    <section className="mx-auto max-w-[1440px] px-4 pb-4 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Segmented Category Controls (Uniform h-9 controls, scrollable on mobile) */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div
            role="tablist"
            aria-label="Feed categories"
            className="no-scrollbar inline-flex max-w-full flex-nowrap items-center gap-1 overflow-x-auto rounded-lg bg-[var(--md-surface-container)] p-1 border border-[var(--md-outline-variant)]/55"
          >
            {categories.map((cat) => {
              const selected = viewMode === 'browse' && activeCategory === cat.index;
              return (
                <button
                  key={`${activeSource}-${cat.slug}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onSelectCategory(cat.index)}
                  className={`h-8 rounded-md px-3 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)] font-semibold'
                      : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'watchlist'}
              onClick={onOpenWatchlist}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'watchlist'
                  ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)] font-semibold'
                  : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">Saved ({watchlistCount})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'history'}
              onClick={onOpenHistory}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'history'
                  ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)] font-semibold'
                  : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]'
              }`}
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">History ({historyCount})</span>
            </button>
          </div>

          {(viewMode === 'search' || viewMode === 'topic') && (
            <button
              type="button"
              onClick={onClearFilter}
              className="h-9 rounded-lg border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-3.5 text-xs font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Back to catalog
            </button>
          )}
        </div>

        {/* Status & Page Controls (Consistent h-9 Sizing) */}
        <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[var(--md-on-surface-variant)]">
            <span className="font-display font-semibold text-[var(--md-on-surface)] truncate max-w-[180px] sm:max-w-none">
              {activeHeading}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums whitespace-nowrap">{itemCount} items</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {isPagedFeed && (
              <>
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={loading}
                  aria-label="Refresh feed"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                <div className="inline-flex h-9 items-center gap-1 rounded-lg bg-[var(--md-surface-container)] p-0.5 border border-[var(--md-outline-variant)]/60">
                  <button
                    type="button"
                    onClick={() => onPageChange(page - 1)}
                    disabled={page <= 1 || loading}
                    aria-label="Previous page"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)] disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="px-2 text-xs font-medium tabular-nums text-[var(--md-on-surface)] whitespace-nowrap">
                    Page {page}{totalPages > 1 ? ` of ${totalPages}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onPageChange(page + 1)}
                    disabled={!hasNext || loading}
                    aria-label="Next page"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)] disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
