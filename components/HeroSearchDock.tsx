'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Bookmark, BookmarkCheck, Film, Loader2, Play, Search, X } from 'lucide-react';
import type { SourceId, VideoCardItem } from '@/lib/types';
import { SOURCE_OPTIONS } from '@/lib/categories';
import { buildWatchHref } from '@/lib/prefs';

interface HeroSearchDockProps {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  activeSource: SourceId;
  activeQuery: string;
  featuredItem: VideoCardItem | null;
  featuredProgress?: number;
  featuredSaved?: boolean;
  onSelectSource: (source: SourceId) => void;
  onSubmitSearch: (query: string) => void;
  onClearSearch: () => void;
  onToggleSaveFeatured?: (item: VideoCardItem) => void;
}

export default function HeroSearchDock({
  searchInputRef,
  activeSource,
  activeQuery,
  featuredItem,
  featuredProgress = 0,
  featuredSaved = false,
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

  const handleClear = () => {
    setDraft('');
    setSuggestions([]);
    setOpenDropdown(false);
    onClearSearch();
    searchInputRef.current?.focus();
  };

  const spotlightPoster = featuredItem?.posterUrl
    ? `/api/proxy/image?url=${encodeURIComponent(featuredItem.posterUrl)}`
    : null;

  const isFeaturedWatchHentai = featuredItem?.source === 'watchhentai';
  const clampedProgress = Math.min(100, Math.max(0, Math.round(featuredProgress * 100)));

  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-5 pb-4 sm:px-6 lg:px-8">
      {/* Unified Search + Source Switcher Toolbar (Consistent Heights across Mobile & Desktop) */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {/* Source Selector */}
        <div
          role="group"
          aria-label="Catalog source"
          className="inline-flex h-10 w-full md:w-auto items-center rounded-lg bg-[var(--md-surface-container)] p-1 border border-[var(--md-outline-variant)]/60"
        >
          {SOURCE_OPTIONS.map((opt) => {
            const active = activeSource === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectSource(opt.id)}
                className={`flex-1 md:flex-initial h-8 rounded-md px-3.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

        {/* Integrated Catalog Search Field */}
        <div ref={containerRef} className="relative w-full md:max-w-lg">
          <form
            onSubmit={handleSubmit}
            className="flex h-10 items-center gap-2 rounded-lg bg-[var(--md-surface-container-low)] pl-3.5 pr-1 border border-[var(--md-outline-variant)]/70 focus-within:border-[var(--md-primary)] transition-colors duration-150"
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
              className="h-full w-full bg-transparent text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/80 focus:outline-none"
            />
            {loadingQuick && (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--md-primary-text)]" aria-hidden="true" />
            )}
            {draft.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search query"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="submit"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-[var(--md-primary)] px-3 text-xs font-semibold text-[var(--md-on-primary)] transition-opacity duration-150 hover:opacity-90 whitespace-nowrap cursor-pointer"
            >
              <span>Search</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>

          {openDropdown && suggestions.length > 0 && (
            <div
              role="listbox"
              aria-label="Quick search results"
              className="absolute left-0 right-0 top-12 z-30 overflow-hidden rounded-xl bg-[var(--md-surface-container)] p-1.5 shadow-xl border border-[var(--md-outline-variant)]/70"
            >
              <div className="flex items-center justify-between px-3 py-1.5 text-xs font-medium text-[var(--md-on-surface-variant)]">
                <span>Quick matches for &ldquo;{draft.trim()}&rdquo;</span>
                <button
                  type="button"
                  onClick={() => {
                    setOpenDropdown(false);
                    onSubmitSearch(draft.trim());
                  }}
                  className="text-[var(--md-primary-text)] hover:underline cursor-pointer"
                >
                  View all results
                </button>
              </div>
              <ul className="divide-y divide-[var(--md-outline-variant)]/40">
                {suggestions.slice(0, 5).map((item) => (
                  <li key={item.url}>
                    <Link
                      href={buildWatchHref(item.url)}
                      onClick={() => setOpenDropdown(false)}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[var(--md-surface-container-high)]"
                    >
                      <div className="relative h-10 w-18 shrink-0 overflow-hidden rounded bg-[var(--md-surface-container-highest)]">
                        {item.posterUrl ? (
                          <img
                            src={`/api/proxy/image?url=${encodeURIComponent(item.posterUrl)}`}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[var(--md-on-surface-variant)]">
                            <Film className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--md-on-surface)]">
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
        </div>
      </div>

      {/* Editorial Cinema Spotlight Frame (No SaaS AI Fluff Copy) */}
      {featuredItem && (
        <div className="mt-4 grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-[var(--md-outline-variant)]/55 bg-[var(--md-surface-container-low)] lg:grid-cols-12">
          <Link
            href={buildWatchHref(featuredItem.url)}
            className="group relative aspect-video lg:aspect-auto lg:min-h-[260px] overflow-hidden bg-[var(--md-surface-container-high)] lg:col-span-7"
          >
            {spotlightPoster && !spotlightImgFailed ? (
              isFeaturedWatchHentai ? (
                <>
                  <img
                    src={spotlightPoster}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-lg"
                  />
                  <img
                    src={spotlightPoster}
                    alt={featuredItem.title}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedSpotlightUrl(featuredItem.url)}
                    className="relative z-[1] mx-auto h-full w-auto max-w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </>
              ) : (
                <img
                  src={spotlightPoster}
                  alt={featuredItem.title}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedSpotlightUrl(featuredItem.url)}
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                />
              )
            ) : null}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
            {clampedProgress > 0 && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 bg-black/55">
                <div
                  style={{ width: `${Math.max(4, clampedProgress)}%` }}
                  className="h-full bg-[var(--md-primary)]"
                />
              </div>
            )}
          </Link>

          <div className="flex flex-col justify-between p-4 sm:p-6 lg:col-span-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--md-on-surface-variant)] tabular-nums">
                <span className="font-semibold text-[var(--md-primary-text)]">Featured</span>
                <span aria-hidden="true">·</span>
                <span>{featuredItem.sourceName || (activeSource === 'watchhentai' ? 'WatchHentai' : 'BrazzPW')}</span>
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

              <h1 className="mt-2 font-display text-xl sm:text-2xl font-bold leading-snug tracking-tight text-[var(--md-on-surface)] line-clamp-2 [text-wrap:balance]">
                {featuredItem.title}
              </h1>

              <p className="mt-2 text-xs sm:text-sm text-[var(--md-on-surface-variant)]">
                Press and hold any catalog card to keep a live preview playing while browsing.
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <Link
                href={buildWatchHref(featuredItem.url)}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--md-primary)] px-4 text-sm font-semibold text-[var(--md-on-primary)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{clampedProgress > 0 ? 'Resume' : 'Watch Now'}</span>
              </Link>

              {onToggleSaveFeatured && (
                <button
                  type="button"
                  onClick={() => onToggleSaveFeatured(featuredItem)}
                  aria-pressed={featuredSaved}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--md-outline-variant)] bg-[var(--md-surface-container)] px-4 text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {featuredSaved ? (
                    <BookmarkCheck className="h-4 w-4 text-[var(--md-primary-text)]" aria-hidden="true" />
                  ) : (
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{featuredSaved ? 'Saved' : 'Watchlist'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
