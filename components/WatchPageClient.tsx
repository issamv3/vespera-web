'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  Clapperboard,
  Film,
  ListVideo,
  Play,
  Share2,
  Tag,
  Users,
} from 'lucide-react';
import type { StreamLink, VideoCardItem, VideoDetail } from '@/lib/types';
import { buildWatchHref, useUserPreferences, writeWatchProgress } from '@/lib/prefs';
import { finishTopProgress, startTopProgress } from '@/lib/progress';
import { normalizeVideoKey } from '@/lib/url-safety';
import { isSeriesCardItem } from '@/lib/utils';
import TopAppBar from './TopAppBar';
import HlsPlayer from './HlsPlayer';
import HorizontalShelf from './HorizontalShelf';
import VideoCard from './VideoCard';
import SiteFooter from './SiteFooter';

interface WatchPageClientProps {
  videoUrl: string;
  initialDetail: VideoDetail | null;
  initialLinks: StreamLink[];
  initialEpisodeUrl: string | null;
  initialError: string | null;
}

export default function WatchPageClient({
  videoUrl,
  initialDetail,
  initialLinks,
  initialEpisodeUrl,
  initialError,
}: WatchPageClientProps) {
  const {
    watchlist,
    watchlistUrls,
    historyByUrl,
    getHistoryEntry,
    toggleSave,
  } = useUserPreferences();

  const [detail] = useState<VideoDetail | null>(initialDetail);
  const [links, setLinks] = useState<StreamLink[]>(initialLinks);
  const [activeEpisodeUrl, setActiveEpisodeUrl] = useState<string | null>(initialEpisodeUrl);
  const [loadingLinks, setLoadingLinks] = useState(false);
  const [linksError, setLinksError] = useState<string | null>(
    initialError || (initialDetail && initialLinks.length === 0 ? 'No stream returned.' : null)
  );
  const [showAllTags, setShowAllTags] = useState(false);
  const [copiedPage, setCopiedPage] = useState(false);
  const [artworkError, setArtworkError] = useState(false);

  const resolveStreamForTarget = useCallback(async (targetUrl: string) => {
    setLoadingLinks(true);
    setLinksError(null);
    startTopProgress();
    try {
      const res = await fetch(`/api/links?data=${encodeURIComponent(targetUrl)}`);
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errBody.error || 'Failed to resolve stream link');
      }
      const payload = (await res.json()) as { links?: StreamLink[] };
      const nextLinks = Array.isArray(payload.links) ? payload.links : [];
      setLinks(nextLinks);
      if (nextLinks.length === 0) {
        setLinksError('No stream source found for this selection.');
      }
    } catch (err) {
      setLinksError(err instanceof Error ? err.message : 'Unable to resolve stream');
    } finally {
      setLoadingLinks(false);
      finishTopProgress();
    }
  }, []);

  const retryResolveLinks = useCallback(async () => {
    const targetData = activeEpisodeUrl || detail?.data || videoUrl;
    if (!targetData) return;
    await resolveStreamForTarget(targetData);
  }, [activeEpisodeUrl, detail?.data, videoUrl, resolveStreamForTarget]);

  const handleSelectEpisode = async (epUrl: string) => {
    setActiveEpisodeUrl(epUrl);
    if (detail && typeof window !== 'undefined') {
      window.history.replaceState(null, '', buildWatchHref(detail.url, epUrl));
    }
    await resolveStreamForTarget(epUrl);
  };

  const cardEquivalent: VideoCardItem | null = useMemo(
    () =>
      detail
        ? {
            title: detail.seriesTitle || detail.title,
            url: detail.url,
            posterUrl: detail.seriesPosterUrl || detail.posterUrl,
            type: detail.type,
            source: detail.source,
            sourceName: detail.sourceName,
            durationLabel: detail.duration
              ? `${detail.duration}:00`
              : detail.year
                ? String(detail.year)
                : null,
            ratingLabel:
              detail.url.includes('/series/') || detail.seriesPosterUrl
                ? 'Series'
                : detail.score
                  ? `${detail.score}%`
                  : null,
          }
        : null,
    [detail]
  );

  const activeEpisodeObj = useMemo(() => {
    if (!detail?.episodes || !activeEpisodeUrl) return null;
    const normActive = normalizeVideoKey(activeEpisodeUrl);
    return (
      detail.episodes.find(
        (ep) => ep.url === activeEpisodeUrl || normalizeVideoKey(ep.url) === normActive
      ) || null
    );
  }, [detail, activeEpisodeUrl]);

  const historyEntry = detail ? getHistoryEntry(detail.url) : undefined;
  const resumeTime =
    historyEntry &&
    (!activeEpisodeUrl ||
      !historyEntry.episodeUrl ||
      normalizeVideoKey(historyEntry.episodeUrl) === normalizeVideoKey(activeEpisodeUrl))
      ? historyEntry.currentTime
      : 0;

  const handleProgress = useCallback(
    (ct: number, dur: number) => {
      if (!cardEquivalent) return;
      writeWatchProgress(
        cardEquivalent,
        ct,
        dur,
        activeEpisodeUrl,
        activeEpisodeObj?.title || null
      );
    },
    [cardEquivalent, activeEpisodeUrl, activeEpisodeObj?.title]
  );

  const isSaved = detail ? watchlistUrls.has(normalizeVideoKey(detail.url)) : false;

  const handleSharePage = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedPage(true);
      setTimeout(() => setCopiedPage(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const showSeriesLink = Boolean(
    detail?.seriesUrl && normalizeVideoKey(detail.seriesUrl) !== normalizeVideoKey(detail.url)
  );
  const isSeriesContext = Boolean(
    detail &&
      detail.source === 'watchhentai' &&
      !detail.url.includes('/movies/') &&
      (detail.seriesPosterUrl ||
        detail.seriesUrl ||
        detail.seriesTitle ||
        (detail.episodes && detail.episodes.length > 1))
  );

  const seriesArtworkUrl =
    isSeriesContext && detail ? detail.seriesPosterUrl || detail.posterUrl : null;
  const proxiedSeriesArtwork =
    seriesArtworkUrl && !artworkError
      ? `/api/proxy/image?url=${encodeURIComponent(seriesArtworkUrl)}`
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      <TopAppBar watchlistCount={watchlist.length} />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-3 py-3 sm:px-6 sm:py-5 lg:px-8">
        {/* Minimal Unboxed Back Navigation (arrow slide + gold text on press) */}
        <div className="mb-3 flex items-center">
          <Link
            href={detail?.source === 'watchhentai' ? '/?source=watchhentai' : '/'}
            className="group/back link-press-gold inline-flex h-9 items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--md-on-surface-variant)]"
          >
            <ArrowLeft className="h-4 w-4 text-[var(--md-primary-text)] transition-transform duration-150 group-hover/back:-translate-x-0.5 group-active/back:-translate-x-1.5" aria-hidden="true" />
            <span>Back to Catalog</span>
          </Link>
        </div>

        {!detail ? (
          <div className="py-14 text-center">
            <h1 className="font-display text-2xl font-bold text-[var(--md-on-surface)]">
              Video Unavailable
            </h1>
            <p className="mt-2 text-sm text-[var(--md-on-surface-variant)]">
              {initialError || 'We could not load this video from the catalog.'}
            </p>
            <Link
              href="/"
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--md-primary)] px-5 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:brightness-105 active:brightness-115"
            >
              Return Home
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Larger Cinema Theater Player */}
            <HlsPlayer
              key={activeEpisodeUrl || detail.url}
              streamLinks={links}
              posterUrl={
                activeEpisodeObj?.posterUrl || detail.posterUrl || detail.seriesPosterUrl || null
              }
              title={
                activeEpisodeObj ? `${detail.seriesTitle || detail.title} — ${activeEpisodeObj.title}` : detail.title
              }
              resolving={loadingLinks}
              resolveError={linksError}
              initialTime={resumeTime}
              onProgress={handleProgress}
              onRetryResolve={retryResolveLinks}
            />

            {/* Episodes Horizontal Swipe Shelf with Episode Artwork */}
            {detail.episodes && detail.episodes.length > 0 && (
              <HorizontalShelf
                ariaLabel="Episodes list"
                maxWidthClass="max-w-none !px-0 !pb-0"
                icon={<ListVideo className="h-4 w-4 text-[var(--md-primary-text)]" aria-hidden="true" />}
                title="Episodes"
                actions={
                  <span className="text-xs font-medium text-[var(--md-on-surface-variant)] tabular-nums">
                    {detail.episodes.length} {detail.episodes.length === 1 ? 'episode' : 'episodes'}
                  </span>
                }
              >
                {detail.episodes.map((ep, idx) => {
                  const normEp = normalizeVideoKey(ep.url);
                  const isActive =
                    activeEpisodeUrl === ep.url ||
                    (activeEpisodeUrl !== null && normalizeVideoKey(activeEpisodeUrl) === normEp);
                  const epThumbRaw = ep.posterUrl || detail.seriesPosterUrl || detail.posterUrl;
                  const epThumb = epThumbRaw
                    ? `/api/proxy/image?url=${encodeURIComponent(epThumbRaw)}`
                    : null;

                  const directEpHist = historyByUrl.get(normEp);
                  const parentMatchedProgress =
                    historyEntry?.episodeUrl && normalizeVideoKey(historyEntry.episodeUrl) === normEp
                      ? historyEntry.progress
                      : 0;
                  const epProgress = Math.max(directEpHist?.progress || 0, parentMatchedProgress);

                  return (
                    <button
                      key={ep.url}
                      type="button"
                      data-testid="episode-card"
                      onClick={() => handleSelectEpisode(ep.url)}
                      aria-pressed={isActive}
                      className="group/ep flex w-[196px] sm:w-[228px] shrink-0 snap-start flex-col text-left cursor-pointer"
                    >
                      <div
                        className={`relative aspect-video w-full overflow-hidden rounded-xl bg-[var(--md-surface-container-highest)] transition-[filter,box-shadow] duration-150 group-active/ep:brightness-110 group-active/ep:ring-2 group-active/ep:ring-[var(--md-primary)] ${
                          isActive ? 'ring-2 ring-[var(--md-primary)]' : ''
                        }`}
                      >
                        {epThumb ? (
                          <img
                            src={epThumb}
                            alt={ep.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover/ep:scale-[1.03] group-active/ep:scale-[1.02]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[var(--md-surface-container)]">
                            <Film className="h-6 w-6 text-[var(--md-on-surface-variant)]/60" aria-hidden="true" />
                          </div>
                        )}

                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />

                        <span className="absolute left-2 bottom-2 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-white tabular-nums">
                          {ep.episodeNumber !== null ? `EP ${ep.episodeNumber}` : `EP ${idx + 1}`}
                        </span>

                        {isActive && (
                          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-[var(--md-primary)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--md-on-primary)]">
                            <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                            <span>Playing</span>
                          </span>
                        )}

                        {epProgress > 0 && (
                          <div
                            aria-label={`Watched ${Math.round(epProgress * 100)}%`}
                            className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25"
                          >
                            <div
                              style={{ width: `${Math.min(100, Math.max(4, epProgress * 100))}%` }}
                              className="h-full bg-[var(--md-primary)]"
                            />
                          </div>
                        )}
                      </div>

                      <div className="pt-2">
                        <p
                          className={`line-clamp-2 text-xs sm:text-[13px] leading-snug transition-colors ${
                            isActive
                              ? 'font-bold text-[var(--md-primary-text)]'
                              : 'font-semibold text-[var(--md-on-surface)] group-hover/ep:text-[var(--md-primary-text)] group-active/ep:text-[#febc10]'
                          }`}
                        >
                          {ep.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </HorizontalShelf>
            )}

            {/* Linked Series / Video Information (Unboxed unified layout; artwork shown only for series) */}
            <section
              aria-label="Video and series information"
              className="border-t border-[var(--md-outline-variant)]/45 pt-5"
            >
              <div
                className={
                  proxiedSeriesArtwork
                    ? 'grid grid-cols-[88px_minmax(0,1fr)] items-start gap-x-4 gap-y-4 sm:grid-cols-[128px_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-6 md:grid-cols-[148px_minmax(0,1fr)]'
                    : 'flex flex-col gap-4'
                }
              >
                {/* Series Poster Artwork — rendered ONLY when video belongs to a series */}
                {proxiedSeriesArtwork && (
                  <div
                    data-testid="series-artwork-poster"
                    className="relative col-start-1 row-start-1 aspect-[7/10] w-full overflow-hidden rounded-lg bg-[var(--md-surface-container)] sm:row-span-2"
                  >
                    <img
                      src={proxiedSeriesArtwork}
                      alt={detail.seriesTitle || detail.title}
                      referrerPolicy="no-referrer"
                      onError={() => setArtworkError(true)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div
                  className={`min-w-0 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between ${
                    proxiedSeriesArtwork ? 'col-start-2 row-start-1' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {(detail.seriesTitle || showSeriesLink) && (
                      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-[var(--md-on-surface-variant)]">
                        <Clapperboard className="h-3.5 w-3.5 shrink-0 text-[var(--md-primary-text)]" aria-hidden="true" />
                        <span>Series:</span>
                        {showSeriesLink && detail.seriesUrl ? (
                          <Link
                            href={buildWatchHref(detail.seriesUrl)}
                            data-testid="series-parent-link"
                            className="font-semibold text-[var(--md-primary-text)] hover:underline underline-offset-2"
                          >
                            {detail.seriesTitle || 'View Full Series'}
                          </Link>
                        ) : (
                          <span className="font-semibold text-[var(--md-on-surface)]">
                            {detail.seriesTitle}
                          </span>
                        )}
                      </div>
                    )}

                    <h1 className="font-display text-base sm:text-2xl font-bold leading-snug sm:leading-tight text-[var(--md-on-surface)] [text-wrap:balance]">
                      {detail.title}
                    </h1>

                    <div className="mt-1.5 sm:mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-[var(--md-on-surface-variant)] tabular-nums">
                      <span className="font-semibold text-[var(--md-primary-text)]">
                        {detail.sourceName}
                      </span>
                      {activeEpisodeObj && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[var(--md-on-surface)]">
                            {activeEpisodeObj.title}
                          </span>
                        </>
                      )}
                      {detail.episodes && detail.episodes.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{detail.episodes.length} episodes</span>
                        </>
                      )}
                      {detail.duration !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{detail.duration} min</span>
                        </>
                      )}
                      {detail.score !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{detail.score}% rating</span>
                        </>
                      )}
                      {detail.year !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{detail.year}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {cardEquivalent && (
                      <button
                        type="button"
                        onClick={() => toggleSave(cardEquivalent)}
                        aria-pressed={isSaved}
                        className={`group/save inline-flex h-8 sm:h-9 items-center gap-1.5 sm:gap-2 rounded-lg px-3 sm:px-4 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          isSaved
                            ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                            : 'bg-[var(--md-surface-container)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] active:text-[#febc10]'
                        }`}
                      >
                        {isSaved ? (
                          <motion.span
                            key="watch-saved"
                            initial={{ y: -3, scale: 0.7 }}
                            animate={{ y: 0, scale: 1 }}
                            transition={{ type: 'spring', stiffness: 520, damping: 18 }}
                          >
                            <BookmarkCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                          </motion.span>
                        ) : (
                          <Bookmark className="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-150 group-active/save:translate-y-0.5" aria-hidden="true" />
                        )}
                        <span className="sm:hidden">{isSaved ? 'Saved' : 'Save'}</span>
                        <span className="hidden sm:inline">{isSaved ? 'Saved in Watchlist' : 'Save to Watchlist'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSharePage}
                      className="group/share inline-flex h-8 sm:h-9 items-center gap-1.5 sm:gap-2 rounded-lg bg-[var(--md-surface-container)] px-3 sm:px-4 text-xs sm:text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] active:text-[#febc10] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {copiedPage ? (
                        <motion.span
                          key="copied"
                          initial={{ scale: 0.75 }}
                          animate={{ scale: 1 }}
                          className="inline-flex items-center gap-1.5 sm:gap-2 text-[var(--md-primary-text)]"
                        >
                          <Check className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                          <span>Copied</span>
                        </motion.span>
                      ) : (
                        <>
                          <Share2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-150 group-active/share:-translate-y-0.5" aria-hidden="true" />
                          <span>Share</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div
                  className={`min-w-0 flex flex-col gap-4 ${
                    proxiedSeriesArtwork
                      ? 'col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-2'
                      : ''
                  }`}
                >
                  {detail.plot && (
                    <p className="max-w-4xl text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
                      {detail.plot}
                    </p>
                  )}

                  {/* Quick Spec Details */}
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5 border-t border-[var(--md-outline-variant)]/45 pt-4 text-xs sm:grid-cols-4">
                    <div>
                      <dt className="text-[var(--md-on-surface-variant)]">Source</dt>
                      <dd className="mt-0.5 font-semibold text-[var(--md-on-surface)]">
                        {detail.sourceName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--md-on-surface-variant)]">Format</dt>
                      <dd className="mt-0.5 font-semibold text-[var(--md-on-surface)]">
                        {isSeriesContext ? 'Series / Episode' : 'Feature Video'}
                      </dd>
                    </div>
                    {links.length > 0 && (
                      <div>
                        <dt className="text-[var(--md-on-surface-variant)]">Available Qualities</dt>
                        <dd className="mt-0.5 font-semibold text-[var(--md-primary-text)] tabular-nums">
                          {links
                            .map((l) => l.label)
                            .filter(Boolean)
                            .join(' · ') || 'Adaptive'}
                        </dd>
                      </div>
                    )}
                    {(detail.episodes?.length || detail.duration || detail.year) && (
                      <div>
                        <dt className="text-[var(--md-on-surface-variant)]">
                          {detail.episodes?.length ? 'Episodes' : detail.duration ? 'Duration' : 'Release'}
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[var(--md-on-surface)] tabular-nums">
                          {detail.episodes?.length
                            ? `${detail.episodes.length} total`
                            : detail.duration
                              ? `${detail.duration} min`
                              : String(detail.year)}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {(detail.actors.length > 0 || detail.tags.length > 0) && (
                    <div
                      data-testid="info-beside-poster-details"
                      className={`grid grid-cols-1 gap-4 border-t border-[var(--md-outline-variant)]/45 pt-4 ${
                        detail.actors.length > 0 && detail.tags.length > 0 ? 'lg:grid-cols-2' : ''
                      }`}
                    >
                      {detail.actors.length > 0 && (
                        <div>
                          <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--md-on-surface-variant)]">
                            <Users className="h-3.5 w-3.5 text-[var(--md-primary-text)]" aria-hidden="true" />
                            <span>Performers / Studios</span>
                          </h2>
                          <div className="flex flex-wrap gap-1.5">
                            {detail.actors.map((actor) => (
                              <Link
                                key={actor}
                                href={`/?source=${encodeURIComponent(detail.source)}&q=${encodeURIComponent(actor)}`}
                                className="inline-flex h-8 items-center rounded-md bg-[var(--md-secondary-container)] px-3 text-xs font-medium text-[var(--md-on-secondary-container)] transition-colors hover:text-[var(--md-primary-text)] active:bg-[var(--md-primary)] active:text-[var(--md-on-primary)]"
                              >
                                {actor}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {detail.tags.length > 0 && (
                        <div>
                          <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold text-[var(--md-on-surface-variant)]">
                            <Tag className="h-3.5 w-3.5 text-[var(--md-primary-text)]" aria-hidden="true" />
                            <span className="tabular-nums">Tags ({detail.tags.length})</span>
                          </h2>
                          <div className="flex flex-wrap gap-1.5">
                            {(showAllTags ? detail.tags : detail.tags.slice(0, 14)).map((tag) => (
                              <Link
                                key={tag}
                                href={`/?source=${encodeURIComponent(detail.source)}&q=${encodeURIComponent(tag)}`}
                                className="inline-flex h-8 items-center rounded-md bg-[var(--md-surface-container)] px-3 text-xs font-medium text-[var(--md-on-surface)] transition-colors hover:bg-[var(--md-surface-container-high)] active:bg-[var(--md-primary)] active:text-[var(--md-on-primary)]"
                              >
                                {tag}
                              </Link>
                            ))}
                            {detail.tags.length > 14 && (
                              <button
                                type="button"
                                onClick={() => setShowAllTags((prev) => !prev)}
                                className="inline-flex h-8 items-center rounded-md bg-[var(--md-primary)] px-3 text-xs font-semibold text-[var(--md-on-primary)] transition-all hover:brightness-105 active:brightness-115 cursor-pointer"
                              >
                                {showAllTags ? 'Show fewer' : `Show all (${detail.tags.length})`}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Recommended Next (Series 9:16 isolated from Videos 16:9) */}
            {detail.recommendations.length > 0 && (() => {
              const recSeries = detail.recommendations.filter(isSeriesCardItem);
              const recVideos = detail.recommendations.filter((r) => !isSeriesCardItem(r));
              const hasBothRecs = recSeries.length > 0 && recVideos.length > 0;
              return (
                <section aria-label="Recommended content" className="space-y-8 border-t border-[var(--md-outline-variant)]/45 pt-5">
                  {recSeries.length > 0 && (
                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <h2 className="font-display text-lg font-bold text-[var(--md-on-surface)]">
                          {hasBothRecs ? 'Recommended Series' : 'Recommended Next'}
                        </h2>
                        <span className="text-xs text-[var(--md-on-surface-variant)] tabular-nums">
                          {recSeries.length} series
                        </span>
                      </div>
                      <div
                        data-testid="watch-recommendations-series-grid"
                        className="grid grid-cols-3 gap-x-2.5 gap-y-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8"
                      >
                        {recSeries.map((rec) => {
                          const key = normalizeVideoKey(rec.url);
                          const recHist = historyByUrl.get(key);
                          return (
                            <VideoCard
                              key={rec.url}
                              item={rec}
                              isSaved={watchlistUrls.has(key)}
                              watchProgress={recHist?.progress || 0}
                              resumeEpisodeUrl={recHist?.episodeUrl || null}
                              onToggleSave={toggleSave}
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {recVideos.length > 0 && (
                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <h2 className="font-display text-lg font-bold text-[var(--md-on-surface)]">
                          {hasBothRecs ? 'Recommended Videos' : 'Recommended Next'}
                        </h2>
                        <span className="text-xs text-[var(--md-on-surface-variant)] tabular-nums">
                          {recVideos.length} videos
                        </span>
                      </div>
                      <div
                        data-testid="watch-recommendations-grid"
                        className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                      >
                        {recVideos.map((rec) => {
                          const key = normalizeVideoKey(rec.url);
                          const recHist = historyByUrl.get(key);
                          return (
                            <VideoCard
                              key={rec.url}
                              item={rec}
                              isSaved={watchlistUrls.has(key)}
                              watchProgress={recHist?.progress || 0}
                              resumeEpisodeUrl={recHist?.episodeUrl || null}
                              onToggleSave={toggleSave}
                            />
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>
              );
            })()}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
