'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Compass, Search } from 'lucide-react';
import type { SourceId, TopicItem } from '@/lib/types';
import { SOURCE_OPTIONS } from '@/lib/categories';
import { useUserPreferences } from '@/lib/prefs';
import TopAppBar from './TopAppBar';
import SiteFooter from './SiteFooter';

interface TopicsDirectoryClientProps {
  brazzTopics: TopicItem[];
  watchHentaiTopics: TopicItem[];
}

export default function TopicsDirectoryClient({
  brazzTopics,
  watchHentaiTopics,
}: TopicsDirectoryClientProps) {
  const { watchlist } = useUserPreferences();
  const [source, setSource] = useState<SourceId>('brazzpw');
  const [filterText, setFilterText] = useState('');

  const activeTopics = source === 'watchhentai' ? watchHentaiTopics : brazzTopics;

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return activeTopics;
    return activeTopics.filter((t) => t.name.toLowerCase().includes(q));
  }, [activeTopics, filterText]);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      <TopAppBar watchlistCount={watchlist.length} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <section className="rounded-xl bg-[var(--md-surface-container-low)] p-5 sm:p-6 border border-[var(--md-outline-variant)]/55">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--md-primary-text)]">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Topics &amp; Genres</span>
              </div>
              <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)]">
                Explore All Channels &amp; Categories
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-[var(--md-on-surface-variant)] tabular-nums">
                Browse {activeTopics.length} indexed channels from {source === 'watchhentai' ? 'WatchHentai' : 'BrazzPW'}.
              </p>

              <div
                role="group"
                aria-label="Topics source"
                className="mt-4 inline-flex h-10 items-center rounded-lg bg-[var(--md-surface-container)] p-1 border border-[var(--md-outline-variant)]/60"
              >
                {SOURCE_OPTIONS.map((opt) => {
                  const active = source === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSource(opt.id)}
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

            <div className="w-full lg:w-80">
              <label htmlFor="topic-filter-input" className="sr-only">
                Filter topics
              </label>
              <div className="flex h-10 items-center gap-2 rounded-lg bg-[var(--md-surface-container-high)] px-3.5 border border-[var(--md-outline-variant)]/60 focus-within:border-[var(--md-primary)]">
                <Search className="h-4 w-4 shrink-0 text-[var(--md-primary-text)]" aria-hidden="true" />
                <input
                  id="topic-filter-input"
                  type="search"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filter topics..."
                  className="h-full w-full bg-transparent text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/80 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Topics list" className="mt-6">
          {filtered.length === 0 ? (
            <div className="rounded-xl bg-[var(--md-surface-container-low)] p-10 text-center border border-[var(--md-outline-variant)]/50">
              <p className="text-sm text-[var(--md-on-surface-variant)]">
                No topics match &ldquo;{filterText}&rdquo;.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {filtered.map((topic) => (
                <Link
                  key={topic.url}
                  href={`/?source=${encodeURIComponent(source)}&topicUrl=${encodeURIComponent(
                    topic.url
                  )}&topicName=${encodeURIComponent(topic.name)}`}
                  className="group flex h-11 items-center justify-between gap-2 rounded-lg bg-[var(--md-surface-container-low)] px-3.5 text-sm font-medium text-[var(--md-on-surface)] border border-[var(--md-outline-variant)]/55 transition-colors hover:bg-[var(--md-primary)] hover:text-[var(--md-on-primary)] hover:border-[var(--md-primary)]"
                >
                  <span className="truncate">{topic.name}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 opacity-60 group-hover:opacity-100" aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
