'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Compass,
  Film,
  Loader2,
  Play,
  Search,
  X,
} from 'lucide-react';
import type { SourceId, VideoCardItem } from '@/lib/types';
import { SOURCE_OPTIONS } from '@/lib/categories';
import { buildWatchHref } from '@/lib/prefs';

interface HeroSearchDockProps {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  searchOpen: boolean;
  onCloseSearch: () => void;
  activeSource: SourceId;
  activeQuery: string;
  featuredItem: VideoCardItem | null;
  featuredProgress?: number;
  featuredSaved?: boolean;
  topicsCount?: number;
  topicsOpen?: boolean;
  onToggleTopics?: () => void;
  onSelectSource: (source: SourceId) => void;
  onSubmitSearch: (query: string) => void;
  onClearSearch: () => void;
  onToggleSaveFeatured?: (item: VideoCardItem) => void;
}

export default function HeroSearchDock({
  searchInputRef,
  searchOpen,
  onCloseSearch,
  activeSource,
  activeQuery,
  featuredItem,
  featuredProgress = 0,
  featuredSaved = false,
  topicsCount = 0,
  topicsOpen = false,
  onToggleTopics,
  onSelectSource,
  onSubmitSearch,
  onClearSearch,
  onToggleSaveFeatured,
}: HeroSearchDockProps) {
  const [draft, setDraft] = useState(activeQuery);
  const [prevActiveQuery, setPrevActiveQuery] = useState(activeQuery);
  if (activeQuery !== prevActiveQuery) {
    setPrevActiveQuery(activeQuery);
    setDraft(activeQuery);
  }

  const [suggestions, setSuggestions] = useState<VideoCardItem[]>([]);
  const [loadingQuick, setLoadingQuick] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(false);
  const [failedSpotlightUrl, setFailedSpotlightUrl] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const spotlightImgFailed = Boolean(featuredItem?.url && failedSpotlightUrl === featuredItem.url);

  const showSearchField = searchOpen || activeQuery.length > 0;

  useEffect(() => {
    if (searchOpen) {
      const id = setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => clearTimeout(id);
    }
  }, [searchOpen, searchInputRef]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = draft.trim();
    if (trimmed.length < 2 || trimmed === activeQuery) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingQuick(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&source=${encodeURIComponent(
            activeSource
          )}&quick=1`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error('Quick search failed');
        const data = (await res.json()) as { items?: VideoCardItem[] };
        setSuggestions(Array.isArray(data.items) ? data.items : []);
        setOpenDropdown(true);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSuggestions([]);
        }
      } finally {
        setLoadingQuick(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
      setLoadingQuick(false);
    };
  }, [draft, activeQuery, activeSource]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setOpenDropdown(false);
    onSubmitSearch(trimmed);
  };

  const handleClearOrClose = () => {
    if (draft.length > 0 || activeQuery.length > 0) {
      setDraft('');
      setSuggestions([]);
      setOpenDropdown(false);
      onClearSearch();
      searchInputRef.current?.focus();
    } else {
      onCloseSearch();
    }
  };

  const spotlightPoster = featuredItem?.posterUrl
    ? `/api/proxy/image?url=${encodeURIComponent(featuredItem.posterUrl)}`
    : null;

  const clampedProgress = Math.min(100, Math.max(0, Math.round(featuredProgress * 100)));

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-3 pb-4 sm:px-6 lg:px-8">
      {/* Expandable Borderless Search Bar */}
      <AnimatePresence initial={false}>
        {showSearchField && (
          <motion.div
            ref={containerRef}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="relative mb-3"
          >
            <form
              onSubmit={handleSubmit}
              className="flex h-11 items-center gap-2.5 rounded-xl bg-[var(--md-surface-container)] px-3.5 transition-colors focus-within:ring-1 focus-within:ring-[var(--md-primary)]/70"
            >
              <Search className="h-4 w-4 shrink-0 text-[var(--md-primary-text)]" aria-hidden="true" />
              <label htmlFor="vespera-search-input" className="sr-only">
                Search videos, series, performers, or tags
              </label>
              <input
                id="vespera-search-input"
                ref={searchInputRef}
                type="search"
                value={draft}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft(val);
                  if (val.trim().length >= 2) {
                    setOpenDropdown(true);
                  } else {
                    setSuggestions([]);
                    setOpenDropdown(false);
                  }
                }}
                onFocus={() => {
                  if (suggestions.length > 0) setOpenDropdown(true);
                }}
                placeholder={
                  activeSource === 'watchhentai'
                    ? 'Search WatchHentai titles...'
                    : 'Search videos, tags, actors...'
                }
                className="h-full w-full bg-transparent text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/75 focus:outline-none"
              />
              {loadingQuick && (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--md-primary-text)]" aria-hidden="true" />
              )}
              {draft.trim().length > 0 && (
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="group/sub inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--md-primary)] text-[var(--md-on-primary)] transition-all active:brightness-110 cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4 transition-transform duration-150 group-active/sub:translate-x-1" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={handleClearOrClose}
                aria-label={draft.length > 0 ? 'Clear search query' : 'Close search'}
                className="group/clr flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] active:text-[#febc10] cursor-pointer"
              >
                <X className="h-4 w-4 transition-transform duration-150 group-active/clr:rotate-90" aria-hidden="true" />
              </button>
            </form>

            {openDropdown && suggestions.length > 0 && (
              <div
                role="listbox"
                aria-label="Quick search results"
                className="absolute left-0 right-0 top-12 z-30 overflow-hidden rounded-xl bg-[var(--md-surface-container)] p-1.5 shadow-2xl border border-[var(--md-outline-variant)]/60"
              >
                <div className="flex items-center justify-between px-3 py-1.5 text-xs font-medium text-[var(--md-on-surface-variant)]">
                  <span>Quick matches for &ldquo;{draft.trim()}&rdquo;</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(false);
                      onSubmitSearch(draft.trim());
                    }}
                    className="link-press-gold text-[var(--md-primary-text)] hover:underline cursor-pointer"
                  >
                    View all results
                  </button>
                </div>
                <ul className="divide-y divide-[var(--md-outline-variant)]/35">
                  {suggestions.slice(0, 5).map((item) => (
                    <li key={item.url}>
                      <Link
                        href={buildWatchHref(item.url)}
                        onClick={() => setOpenDropdown(false)}
                        className="group/qm flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[var(--md-surface-container-high)] active:bg-[var(--md-surface-container-highest)]"
                      >
                        <div className="relative h-10 w-18 shrink-0 overflow-hidden rounded-md bg-[var(--md-surface-container-highest)]">
                          {item.posterUrl ? (
                            <img
                              src={`/api/proxy/image?url=${encodeURIComponent(item.posterUrl)}`}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition-transform duration-150 group-active/qm:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--md-on-surface-variant)]">
                              <Film className="h-4 w-4" aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[var(--md-on-surface)] transition-colors group-active/qm:text-[#febc10]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--md-on-surface-variant)] tabular-nums">
                            {item.sourceName || 'Stream'}
                            {item.durationLabel ? ` · ${item.durationLabel}` : ''}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Borderless Source Switcher + Topics Trigger (gold press color + sliding bar, no shrink) */}
      <div className="mb-3 flex items-center justify-between gap-4 border-b border-[var(--md-outline-variant)]/45">
        <div role="group" aria-label="Catalog source" className="flex items-center gap-5">
          {SOURCE_OPTIONS.map((opt) => {
            const active = activeSource === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectSource(opt.id)}
                className={`relative pb-2.5 pt-1 text-sm font-semibold transition-colors active:text-[#febc10] whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-[var(--md-on-surface)]'
                    : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                }`}
              >
                <span>{opt.name}</span>
                {active && (
                  <motion.span
                    layoutId="source-tab-underline"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--md-primary)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {topicsCount > 0 && onToggleTopics && (
          <button
            type="button"
            onClick={onToggleTopics}
            aria-expanded={topicsOpen}
            className={`group/topics inline-flex items-center gap-1.5 pb-2.5 pt-1 text-xs sm:text-sm font-medium transition-colors active:text-[#febc10] cursor-pointer whitespace-nowrap ${
              topicsOpen
                ? 'text-[var(--md-primary-text)]'
                : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
            }`}
          >
            <Compass
              className={`h-3.5 w-3.5 transition-transform duration-200 group-active/topics:rotate-45 ${
                topicsOpen ? 'rotate-45' : ''
              }`}
              aria-hidden="true"
            />
            <span>Topics</span>
          </button>
        )}
      </div>

      {/* Content-First Cinema Spotlight */}
      {featuredItem && !activeQuery && (
        <div className="group/hero relative overflow-hidden rounded-2xl bg-[var(--md-surface-container-low)]">
          <Link
            href={buildWatchHref(featuredItem.url)}
            className="relative block aspect-[16/10] sm:aspect-[21/9] lg:max-h-[400px] w-full overflow-hidden"
          >
            {spotlightPoster && !spotlightImgFailed ? (
              <img
                src={spotlightPoster}
                alt={featuredItem.title}
                referrerPolicy="no-referrer"
                onError={() => setFailedSpotlightUrl(featuredItem.url)}
                className="h-full w-full object-cover transition-all duration-300 group-hover/hero:scale-[1.02] group-active/hero:brightness-110"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[var(--md-surface-container-high)]">
                <Film className="h-10 w-10 text-[var(--md-on-surface-variant)]/60" aria-hidden="true" />
              </div>
            )}

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/10" />

            {clampedProgress > 0 && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 bg-white/20">
                <div
                  style={{ width: `${Math.max(4, clampedProgress)}%` }}
                  className="h-full bg-[var(--md-primary)]"
                />
              </div>
            )}
          </Link>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col justify-end p-4 sm:p-6 lg:p-8">
            <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-medium text-white/80 tabular-nums">
              <span className="font-semibold text-[var(--md-primary)]">Featured</span>
              <span aria-hidden="true">·</span>
              <span>
                {featuredItem.sourceName ||
                  (activeSource === 'watchhentai' ? 'WatchHentai' : 'BrazzPW')}
              </span>
              {featuredItem.durationLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{featuredItem.durationLabel}</span>
                </>
              )}
              {featuredItem.ratingLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{featuredItem.ratingLabel}</span>
                </>
              )}
            </div>

            <h1 className="mt-1.5 max-w-3xl font-display text-lg sm:text-2xl lg:text-3xl font-bold leading-snug tracking-tight text-white line-clamp-2 [text-wrap:balance] transition-colors group-active/hero:text-[#febc10]">
              {featuredItem.title}
            </h1>

            <div className="pointer-events-auto mt-3 sm:mt-4 flex items-center gap-2.5">
              <Link
                href={buildWatchHref(featuredItem.url)}
                className="group/cta inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--md-primary)] px-4 sm:px-5 text-xs sm:text-sm font-semibold text-[var(--md-on-primary)] shadow-lg transition-all hover:brightness-105 active:brightness-115 active:shadow-[0_0_18px_rgba(254,188,16,0.45)] whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-current transition-transform duration-150 group-hover/cta:translate-x-0.5 group-active/cta:translate-x-1.5" aria-hidden="true" />
                <span>{clampedProgress > 0 ? 'Resume' : 'Watch Now'}</span>
              </Link>

              {onToggleSaveFeatured && (
                <button
                  type="button"
                  onClick={() => onToggleSaveFeatured(featuredItem)}
                  aria-pressed={featuredSaved}
                  aria-label={featuredSaved ? 'Remove featured from watchlist' : 'Save featured to watchlist'}
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-lg backdrop-blur-md transition-colors cursor-pointer ${
                    featuredSaved
                      ? 'bg-[var(--md-primary)]/25 text-[var(--md-primary)]'
                      : 'bg-white/15 text-white hover:bg-white/25 active:text-[#febc10]'
                  }`}
                >
                  {featuredSaved ? (
                    <motion.span
                      key="hero-saved"
                      initial={{ y: -3, scale: 0.75 }}
                      animate={{ y: 0, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 18 }}
                    >
                      <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                    </motion.span>
                  ) : (
                    <Bookmark className="h-4 w-4 transition-transform duration-150 active:translate-y-0.5" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
