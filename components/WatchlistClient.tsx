'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bookmark, History, Trash2 } from 'lucide-react';
import { useUserPreferences } from '@/lib/prefs';
import TopAppBar from './TopAppBar';
import VideoGrid from './VideoGrid';
import SiteFooter from './SiteFooter';

interface WatchlistClientProps {
  initialTab?: 'saved' | 'history';
}

export default function WatchlistClient({ initialTab = 'saved' }: WatchlistClientProps) {
  const {
    watchlist,
    watchlistUrls,
    history,
    historyByUrl,
    toggleSave,
    clearWatchlist,
    clearHistory,
  } = useUserPreferences();

  const [activeTab, setActiveTab] = useState<'saved' | 'history'>(initialTab);

  const historyItems = history.map((entry) => entry.item);
  const displayedItems = activeTab === 'history' ? historyItems : watchlist;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      <TopAppBar watchlistCount={watchlist.length} />

      <main className="flex-1">
        <section className="mx-auto max-w-[1440px] px-4 pt-6 pb-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 rounded-xl bg-[var(--md-surface-container-low)] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 border border-[var(--md-outline-variant)]/55">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--md-primary-text)]">
                {activeTab === 'history' ? (
                  <History className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{activeTab === 'history' ? 'Playback Progress' : 'Saved Collection'}</span>
              </div>
              <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)]">
                {activeTab === 'history' ? 'Watch History' : 'Your Watchlist'}
              </h1>
              <p className="mt-1.5 text-sm text-[var(--md-on-surface-variant)] tabular-nums">
                {activeTab === 'history'
                  ? `${history.length} watched ${history.length === 1 ? 'item' : 'items'} with synced Mango Yellow progress.`
                  : `${watchlist.length} ${watchlist.length === 1 ? 'video' : 'videos'} saved locally in your browser.`}
              </p>

              <div
                role="tablist"
                aria-label="Library sections"
                className="mt-4 inline-flex h-10 items-center rounded-lg bg-[var(--md-surface-container)] p-1 border border-[var(--md-outline-variant)]/60"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'saved'}
                  onClick={() => setActiveTab('saved')}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'saved'
                      ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                      : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="tabular-nums">Saved ({watchlist.length})</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'history'}
                  onClick={() => setActiveTab('history')}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === 'history'
                      ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                      : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                  }`}
                >
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="tabular-nums">History ({history.length})</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
              {displayedItems.length > 0 && (
                <button
                  type="button"
                  onClick={activeTab === 'history' ? clearHistory : clearWatchlist}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--md-outline-variant)] bg-[var(--md-surface-container)] px-4 text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>{activeTab === 'history' ? 'Clear History' : 'Clear Saved'}</span>
                </button>
              )}
              <Link
                href="/"
                className="inline-flex h-9 items-center rounded-lg bg-[var(--md-primary)] px-4 text-sm font-semibold text-[var(--md-on-primary)] hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                Discover More
              </Link>
            </div>
          </div>
        </section>

        <VideoGrid
          items={displayedItems}
          loading={false}
          error={null}
          viewMode={activeTab === 'history' ? 'history' : 'watchlist'}
          searchQuery=""
          watchlistUrls={watchlistUrls}
          historyByUrl={historyByUrl}
          onToggleSave={toggleSave}
          onRetry={() => {}}
          onBrowseCatalog={() => {
            window.location.href = '/';
          }}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
