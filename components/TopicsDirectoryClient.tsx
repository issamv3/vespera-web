'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowUpRight, Compass, Search } from 'lucide-react';
import type { SourceId, TopicItem } from '@/lib/types';
import { SOURCE_OPTIONS } from '@/lib/categories';
import { useUserPreferences } from '@/lib/prefs';
import { buildTopicHref } from '@/lib/seo';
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
        <section>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-[var(--md-outline-variant)]/45 pb-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--md-primary-text)]">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Topics &amp; Genres</span>
              </div>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)]">
                Explore Channels &amp; Categories
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-[var(--md-on-surface-variant)] tabular-nums">
                {activeTopics.length} indexed channels from {source === 'watchhentai' ? 'WatchHentai' : 'BrazzPW'}.
              </p>

              <div role="group" aria-label="Topics source" className="mt-4 flex items-center gap-5">
                {SOURCE_OPTIONS.map((opt) => {
                  const active = source === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSource(opt.id)}
                      className={`relative pb-1.5 text-sm font-semibold transition-colors active:text-[#febc10] whitespace-nowrap cursor-pointer ${
                        active
                          ? 'text-[var(--md-on-surface)]'
                          : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                      }`}
                    >
                      <span>{opt.name}</span>
                      {active && (
                        <motion.span
                          layoutId="topics-source-underline"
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

            <div className="w-full lg:w-80">
              <label htmlFor="topic-filter-input" className="sr-only">
                Filter topics
              </label>
              <div className="flex h-10 items-center gap-2 rounded-xl bg-[var(--md-surface-container)] px-3.5 focus-within:ring-1 focus-within:ring-[var(--md-primary)]/70">
                <Search className="h-4 w-4 shrink-0 text-[var(--md-primary-text)]" aria-hidden="true" />
                <input
                  id="topic-filter-input"
                  type="search"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filter topics..."
                  className="h-full w-full bg-transparent text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/75 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Topics list" className="mt-6">
          {filtered.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-sm text-[var(--md-on-surface-variant)]">
                No topics match &ldquo;{filterText}&rdquo;.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {filtered.map((topic) => (
                <Link
                  key={topic.url}
                  href={buildTopicHref(topic, source)}
                  className="group flex h-11 items-center justify-between gap-2 rounded-xl bg-[var(--md-surface-container-low)] px-3.5 text-sm font-medium text-[var(--md-on-surface)] transition-colors duration-150 hover:bg-[var(--md-primary)] hover:text-[var(--md-on-primary)] active:bg-[#febc10] active:text-[#120d00]"
                >
                  <span className="truncate">{topic.name}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 opacity-50 transition-transform duration-150 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-active:translate-x-1 group-active:-translate-y-1" aria-hidden="true" />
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
