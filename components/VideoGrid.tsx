'use client';

import { AlertCircle, Bookmark, Film, History, RefreshCw, SearchX } from 'lucide-react';
import type { VideoCardItem, WatchHistoryEntry } from '@/lib/types';
import { normalizeVideoKey } from '@/lib/url-safety';
import VideoCard from './VideoCard';

interface VideoGridProps {
  items: VideoCardItem[];
  loading: boolean;
  error: string | null;
  viewMode: 'browse' | 'search' | 'topic' | 'watchlist' | 'history';
  searchQuery: string;
  watchlistUrls: Set<string>;
  historyByUrl?: Map<string, WatchHistoryEntry>;
  onToggleSave: (item: VideoCardItem) => void;
  onRetry: () => void;
  onBrowseCatalog: () => void;
}

export default function VideoGrid({
  items,
  loading,
  error,
  viewMode,
  searchQuery,
  watchlistUrls,
  historyByUrl,
  onToggleSave,
  onRetry,
  onBrowseCatalog,
}: VideoGridProps) {
  if (loading && items.length === 0) {
    return (
      <section aria-label="Loading videos" className="mx-auto max-w-[1440px] px-4 pb-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-[var(--md-surface-container-low)] p-2.5 border border-[var(--md-outline-variant)]/40"
            >
              <div className="aspect-video w-full rounded-lg bg-[var(--md-surface-container-high)] animate-pulse" />
              <div className="mt-2.5 h-4 w-5/6 rounded bg-[var(--md-surface-container-high)] animate-pulse" />
              <div className="mt-1.5 h-4 w-2/3 rounded bg-[var(--md-surface-container-high)] animate-pulse" />
              <div className="mt-3 flex h-9 items-center justify-between">
                <div className="h-3 w-24 rounded bg-[var(--md-surface-container-high)] animate-pulse" />
                <div className="h-8 w-8 rounded-lg bg-[var(--md-surface-container-high)] animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center rounded-xl bg-[var(--md-error-container)]/35 px-6 py-12 text-center border border-[var(--md-error)]/30">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--md-error-container)] text-[var(--md-on-error-container)]">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-[var(--md-on-surface)]">
            Unable to load video feed
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[var(--md-on-surface-variant)]">
            {error}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--md-primary)] px-5 text-sm font-semibold text-[var(--md-on-primary)] hover:opacity-90 transition-opacity cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center rounded-xl bg-[var(--md-surface-container-low)] px-6 py-14 text-center border border-[var(--md-outline-variant)]/50">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]">
            {viewMode === 'watchlist' ? (
              <Bookmark className="h-5 w-5" aria-hidden="true" />
            ) : viewMode === 'history' ? (
              <History className="h-5 w-5" aria-hidden="true" />
            ) : viewMode === 'search' ? (
              <SearchX className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Film className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-[var(--md-on-surface)]">
            {viewMode === 'watchlist'
              ? 'Your watchlist is empty'
              : viewMode === 'history'
              ? 'No watch history yet'
              : viewMode === 'search'
              ? `No videos found for "${searchQuery}"`
              : 'No videos available on this page'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[var(--md-on-surface-variant)]">
            {viewMode === 'watchlist'
              ? 'Bookmark any video card while browsing to keep quick access to it here.'
              : viewMode === 'history'
              ? 'Videos you play are automatically tracked with a yellow progress bar so you can pick up where you left off.'
              : 'Try adjusting your search keywords or returning to the main category catalog.'}
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--md-primary)] px-5 text-sm font-semibold text-[var(--md-on-primary)] hover:opacity-90 transition-opacity cursor-pointer"
          >
            <span>Browse Catalog</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Video catalog" className="mx-auto max-w-[1440px] px-4 pb-8 sm:px-6 lg:px-8">
      <div
        data-testid="video-grid"
        className={`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 transition-opacity duration-200 ${
          loading ? 'opacity-60 pointer-events-none' : 'opacity-100'
        }`}
      >
        {items.map((item) => {
          const key = normalizeVideoKey(item.url);
          const historyEntry = historyByUrl?.get(key);
          return (
            <VideoCard
              key={item.url}
              item={item}
              isSaved={watchlistUrls.has(key)}
              watchProgress={historyEntry?.progress || 0}
              resumeEpisodeUrl={historyEntry?.episodeUrl || null}
              onToggleSave={onToggleSave}
            />
          );
        })}
      </div>
    </section>
  );
}
