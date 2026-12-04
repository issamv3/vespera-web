'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { Bookmark, BookmarkCheck, Film } from 'lucide-react';
import type { VideoCardItem } from '@/lib/types';
import { buildWatchHref } from '@/lib/prefs';
import { isSeriesCardItem } from '@/lib/utils';

interface VideoCardProps {
  item: VideoCardItem;
  isSaved: boolean;
  watchProgress?: number;
  resumeEpisodeUrl?: string | null;
  onToggleSave: (item: VideoCardItem) => void;
}

const HOLD_DELAY_MS = 220;

export default function VideoCard({
  item,
  isSaved,
  watchProgress = 0,
  resumeEpisodeUrl = null,
  onToggleSave,
}: VideoCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [previewActive, setPreviewActive] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [resolvedPreviewUrl, setResolvedPreviewUrl] = useState<string | null>(
    item.previewUrl || null
  );
  const [previewThumbs, setPreviewThumbs] = useState<string[]>(item.previewThumbs || []);
  const [thumbSlideIdx, setThumbSlideIdx] = useState(0);
  const [previewFailed, setPreviewFailed] = useState(false);

  const cardRef = useRef<HTMLElement>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdTriggeredRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const fetchedFallbackRef = useRef(false);

  const isWatchHentai = item.source === 'watchhentai';
  const isSeries = isSeriesCardItem(item);

  const proxiedPoster = item.posterUrl
    ? `/api/proxy/image?url=${encodeURIComponent(item.posterUrl)}`
    : null;

  const proxiedPreview = resolvedPreviewUrl
    ? `/api/proxy/media?url=${encodeURIComponent(resolvedPreviewUrl)}`
    : null;

  const isGifPreview = Boolean(
    resolvedPreviewUrl && /\.(gif|webp)(\?|$)/i.test(resolvedPreviewUrl)
  );

  const watchHref = buildWatchHref(item.url, resumeEpisodeUrl);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearHoldTimer();
  }, [clearHoldTimer]);

  // Sticky preview: keep playing after pointer release, stop ONLY when card leaves the viewport
  useEffect(() => {
    if (!previewActive) return;
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            setPreviewActive(false);
            setPreviewReady(false);
            setThumbSlideIdx(0);
          }
        }
      },
      { threshold: 0.05 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [previewActive]);

  // Cycle episode storyboard frames if WatchHentai frames are active
  useEffect(() => {
    if (!previewActive || proxiedPreview || previewThumbs.length <= 1) return;
    const id = setInterval(() => {
      setThumbSlideIdx((prev) => (prev + 1) % previewThumbs.length);
    }, 1100);
    return () => clearInterval(id);
  }, [previewActive, proxiedPreview, previewThumbs.length]);

  const fetchFallbackPreview = useCallback(async () => {
    if (fetchedFallbackRef.current) return;
    fetchedFallbackRef.current = true;
    try {
      if (isWatchHentai) {
        const res = await fetch(
          `/api/preview?source=watchhentai&url=${encodeURIComponent(item.url)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { previewThumbs?: string[] };
        if (Array.isArray(data.previewThumbs) && data.previewThumbs.length > 0) {
          setPreviewThumbs(data.previewThumbs);
          setPreviewReady(true);
        }
        return;
      }

      if (!item.postId) return;
      const res = await fetch(`/api/preview?postId=${encodeURIComponent(item.postId)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { previewUrl?: string | null };
      if (data.previewUrl) {
        setPreviewFailed(false);
        setPreviewReady(false);
        setResolvedPreviewUrl(data.previewUrl);
      }
    } catch {
      // Ignore fallback fetch errors
    }
  }, [isWatchHentai, item.postId, item.url]);

  const startHoldTimer = (clientX: number, clientY: number) => {
    clearHoldTimer();
    holdTriggeredRef.current = false;
    cardRef.current?.removeAttribute('data-hold-triggered');
    pointerStartRef.current = { x: clientX, y: clientY };

    holdTimerRef.current = setTimeout(() => {
      holdTriggeredRef.current = true;
      cardRef.current?.setAttribute('data-hold-triggered', 'true');
      setPreviewReady(false);
      setPreviewActive(true);
      if (isWatchHentai && previewThumbs.length === 0) {
        void fetchFallbackPreview();
      } else if (!resolvedPreviewUrl && item.postId) {
        void fetchFallbackPreview();
      }
    }, HOLD_DELAY_MS);
  };

  // Lifting finger / moving away must NOT stop the running preview — only cancel an un-triggered hold timer
  const releaseHoldPointer = () => {
    clearHoldTimer();
    pointerStartRef.current = null;
  };

  const activeSlideThumb =
    !proxiedPreview && previewThumbs.length > 0
      ? `/api/proxy/image?url=${encodeURIComponent(
          previewThumbs[thumbSlideIdx % previewThumbs.length]
        )}`
      : null;

  const metaParts: string[] = [];
  if (item.sourceName) metaParts.push(item.sourceName);
  if (item.viewsLabel) metaParts.push(isWatchHentai ? item.viewsLabel : `${item.viewsLabel} views`);
  if (item.ratingLabel) metaParts.push(item.ratingLabel);
  if (metaParts.length === 0) metaParts.push('Stream');

  const clampedProgress = Math.min(100, Math.max(0, Math.round(watchProgress * 100)));

  return (
    <article
      ref={cardRef}
      data-previewing={previewActive ? 'true' : 'false'}
      data-preview-ready={previewReady ? 'true' : 'false'}
      className="group flex flex-col"
    >
      <Link
        href={watchHref}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          startHoldTimer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!pointerStartRef.current || !holdTimerRef.current) return;
          const dx = Math.abs(e.clientX - pointerStartRef.current.x);
          const dy = Math.abs(e.clientY - pointerStartRef.current.y);
          if (dx > 10 || dy > 10) {
            clearHoldTimer();
            pointerStartRef.current = null;
          }
        }}
        onPointerUp={releaseHoldPointer}
        onPointerLeave={releaseHoldPointer}
        onPointerCancel={releaseHoldPointer}
        onContextMenu={(e) => {
          if (previewActive || holdTriggeredRef.current) {
            e.preventDefault();
          }
        }}
        onClick={(e) => {
          if (holdTriggeredRef.current) {
            e.preventDefault();
            holdTriggeredRef.current = false;
            cardRef.current?.removeAttribute('data-hold-triggered');
          }
        }}
        className="flex flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] rounded-xl select-none"
      >
        <div
          className={`relative ${
            isSeries ? 'aspect-[7/10]' : 'aspect-video'
          } w-full overflow-hidden rounded-xl bg-[var(--md-surface-container)] transition-[filter,box-shadow] duration-150 group-active:brightness-110 group-active:ring-1 group-active:ring-[var(--md-primary)]/50`}
        >
          {proxiedPoster && !imgFailed ? (
            <img
              src={proxiedPoster}
              alt={item.title}
              loading="lazy"
              draggable={false}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03] group-active:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[var(--md-surface-container)] to-[var(--md-surface-container-high)] text-[var(--md-on-surface-variant)]">
              <Film className="h-6 w-6 opacity-70" aria-hidden="true" />
              <span className="px-4 text-center text-xs font-medium line-clamp-1 opacity-75">
                {item.title}
              </span>
            </div>
          )}

          {/* Bottom-right clean duration/year timestamp */}
          {item.durationLabel && !previewActive && (
            <span className="pointer-events-none absolute right-2 bottom-2 z-[5] rounded bg-black/80 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-white backdrop-blur-xs">
              {item.durationLabel}
            </span>
          )}

          {/* Sticky Press-and-Hold Preview Layer */}
          {previewActive && !previewFailed && (
            <div className="pointer-events-none absolute inset-0 z-10">
              {proxiedPreview ? (
                isGifPreview ? (
                  <img
                    src={proxiedPreview}
                    alt={`${item.title} animated preview`}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    onLoad={() => setPreviewReady(true)}
                    onError={() => {
                      setPreviewFailed(true);
                      void fetchFallbackPreview();
                    }}
                    className={`h-full w-full object-cover transition-opacity duration-150 ${
                      previewReady ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                ) : (
                  <video
                    src={proxiedPreview}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    onLoadedData={() => setPreviewReady(true)}
                    onPlaying={() => setPreviewReady(true)}
                    onError={() => {
                      setPreviewFailed(true);
                      void fetchFallbackPreview();
                    }}
                    className={`h-full w-full object-cover transition-opacity duration-150 ${
                      previewReady ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                )
              ) : activeSlideThumb ? (
                <img
                  src={activeSlideThumb}
                  alt={`${item.title} preview frame`}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onLoad={() => setPreviewReady(true)}
                  className="h-full w-full object-cover transition-opacity duration-200"
                />
              ) : null}

              <span className="absolute top-2 left-2 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--md-primary)]">
                {previewReady ? 'Preview' : 'Loading…'}
              </span>
            </div>
          )}

          {/* Watch History Progress Bar */}
          {clampedProgress > 0 && (
            <div
              data-testid="card-watch-progress"
              aria-label={`Watched ${clampedProgress}%`}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-black/55"
            >
              <div
                style={{ width: `${Math.max(4, clampedProgress)}%` }}
                className="h-full bg-[var(--md-primary)]"
              />
            </div>
          )}
        </div>

        <h2
          className={`font-display font-semibold leading-snug text-[var(--md-on-surface)] line-clamp-2 group-hover:text-[var(--md-primary-text)] group-active:text-[#febc10] transition-colors ${
            isSeries ? 'mt-1.5 text-xs sm:text-[13px]' : 'mt-2 text-sm'
          }`}
        >
          {item.title}
        </h2>
      </Link>

      {/* Compact metadata row directly beneath title */}
      <div className="mt-0.5 flex items-center justify-between gap-1.5">
        <div
          className={`flex min-w-0 items-center gap-1 text-[var(--md-on-surface-variant)] truncate tabular-nums ${
            isSeries ? 'text-[11px]' : 'gap-1.5 text-xs'
          }`}
        >
          {metaParts.map((part, idx) => (
            <span
              key={`${part}-${idx}`}
              className={`inline-flex items-center shrink-0 ${isSeries ? 'gap-1' : 'gap-1.5'}`}
            >
              {idx > 0 && <span aria-hidden="true">·</span>}
              <span>{part}</span>
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onToggleSave(item)}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove "${item.title}" from watchlist` : `Save "${item.title}" to watchlist`}
          className={`group/bm inline-flex shrink-0 items-center justify-center rounded-full transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] ${
            isSeries ? 'h-7 w-7' : 'h-8 w-8'
          } ${
            isSaved
              ? 'text-[var(--md-primary-text)] bg-[var(--md-primary)]/12'
              : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] active:text-[#febc10]'
          }`}
        >
          {isSaved ? (
            <motion.span
              key="saved"
              initial={{ y: -4, scale: 0.7 }}
              animate={{ y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 520, damping: 18 }}
            >
              <BookmarkCheck className={isSeries ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
            </motion.span>
          ) : (
            <Bookmark
              className={`${isSeries ? 'h-3.5 w-3.5' : 'h-4 w-4'} transition-transform duration-150 group-active/bm:translate-y-0.5`}
              aria-hidden="true"
            />
          )}
        </button>
      </div>
    </article>
  );
}
