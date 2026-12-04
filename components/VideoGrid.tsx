'use client';

import { AlertCircle, Bookmark, Clapperboard, Film, History, RefreshCw, SearchX } from 'lucide-react';
import type { VideoCardItem, WatchHistoryEntry } from '@/lib/types';
import { normalizeVideoKey } from '@/lib/url-safety';
import { isSeriesCardItem } from '@/lib/utils';
import VideoCard from './VideoCard';

interface VideoGridProps {
  items: VideoCardItem[];
  loading: boolean;
  error: string | null;
  viewMode: 'browse' | 'search' | 'topic' | 'watchlist' | 'history';
  searchQuery: string;
  watchlistUrls: Set<string>;
  historyByUrl?: Map<string, WatchHistoryEntry>;
  defaultPortrait?: boolean;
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
  defaultPortrait = false,
  onToggleSave,
  onRetry,
  onBrowseCatalog,
}: VideoGridProps) {
  if (loading && items.length === 0) {
    return (
      <section aria-label="Loading videos" className="mx-auto max-w-[1440px] px-4 pb-10 sm:px-6 lg:px-8">
        <div
          className={
            defaultPortrait
              ? 'grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8'
              : 'grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
          }
        >
          {Array.from({ length: 12 }).map((_, idx) => (
            <div key={idx} className="flex flex-col">
              <div
                className={`${
                  defaultPortrait ? 'aspect-[7/10]' : 'aspect-video'
                } w-full rounded-xl bg-[var(--md-surface-container)] animate-pulse`}
              />
              <div className="mt-2 h-4 w-5/6 rounded bg-[var(--md-surface-container)] animate-pulse" />
              <div className="mt-1.5 flex h-7 items-center justify-between">
                <div className="h-3 w-24 rounded bg-[var(--md-surface-container)] animate-pulse" />
                <div className="h-7 w-7 rounded-full bg-[var(--md-surface-container)] animate-pulse" />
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
        <div className="flex flex-col items-center justify-center py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--md-error-container)] text-[var(--md-on-error-container)]">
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
            className="group/retry mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--md-primary)] px-5 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:brightness-105 active:brightness-115 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 transition-transform duration-200 group-active/retry:rotate-180" aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--md-surface-container)] text-[var(--md-primary-text)]">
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
              ? 'Videos you play are automatically tracked with a progress bar so you can pick up where you left off.'
              : 'Try adjusting your search keywords or returning to the main category catalog.'}
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--md-primary)] px-5 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:brightness-105 active:brightness-115 cursor-pointer"
          >
            <span>Browse Catalog</span>
          </button>
        </div>
      </section>
    );
  }

  const seriesItems = items.filter(isSeriesCardItem);
  const videoItems = items.filter((item) => !isSeriesCardItem(item));
  const hasBothTypes = seriesItems.length > 0 && videoItems.length > 0;

  const renderCard = (item: VideoCardItem) => {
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
  };

  return (
    <section
      aria-label="Catalog grid"
      className={`mx-auto max-w-[1440px] space-y-8 px-4 pb-8 sm:px-6 lg:px-8 transition-opacity duration-200 ${
        loading ? 'opacity-60 pointer-events-none' : 'opacity-100'
      }`}
    >
      {seriesItems.length > 0 && (
        <div>
          {hasBothTypes && (
            <div className="mb-3 flex items-center justify-between border-b border-[var(--md-outline-variant)]/45 pb-2">
              <div className="flex items-center gap-2">
                <Clapperboard className="h-4 w-4 text-[var(--md-primary-text)]" aria-hidden="true" />
                <h2 className="font-display text-base sm:text-lg font-bold text-[var(--md-on-surface)]">
                  Series
                </h2>
              </div>
              <span className="text-xs font-medium text-[var(--md-on-surface-variant)] tabular-nums">
                {seriesItems.length} series
              </span>
            </div>
          )}
          <div
            data-testid="series-grid"
            className="grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8"
          >
            {seriesItems.map(renderCard)}
          </div>
        </div>
      )}

      {videoItems.length > 0 && (
        <div>
          {hasBothTypes && (
            <div className="mb-3 flex items-center justify-between border-b border-[var(--md-outline-variant)]/45 pb-2">
              <div className="flex items-center gap-2">
                <Film className="h-4 w-4 text-[var(--md-primary-text)]" aria-hidden="true" />
                <h2 className="font-display text-base sm:text-lg font-bold text-[var(--md-on-surface)]">
                  Videos
                </h2>
              </div>
              <span className="text-xs font-medium text-[var(--md-on-surface-variant)] tabular-nums">
                {videoItems.length} {videoItems.length === 1 ? 'video' : 'videos'}
              </span>
            </div>
          )}
          <div
            data-testid="video-grid"
            className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {videoItems.map(renderCard)}
          </div>
        </div>
      )}
    </section>
  );
}
