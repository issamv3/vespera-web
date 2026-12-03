'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bookmark, BookmarkCheck, Film } from 'lucide-react';
import type { VideoCardItem } from '@/lib/types';
import { buildWatchHref } from '@/lib/prefs';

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
    pointerStartRef.current = { x: clientX, y: clientY };

    holdTimerRef.current = setTimeout(() => {
      holdTriggeredRef.current = true;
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
      className="group flex flex-col rounded-xl bg-[var(--md-surface-container-low)] p-2.5 border border-[var(--md-outline-variant)]/55 transition-colors duration-150 hover:bg-[var(--md-surface-container)] hover:border-[var(--md-primary)]/60"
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
          }
        }}
        className="flex flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] rounded-lg select-none"
      >
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-[var(--md-surface-container-high)]">
          {proxiedPoster && !imgFailed ? (
            isWatchHentai ? (
              <>
                <img
                  src={proxiedPoster}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-md"
                />
                <img
                  src={proxiedPoster}
                  alt={item.title}
                  loading="lazy"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="relative z-[1] mx-auto h-full w-auto max-w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
                />
              </>
            ) : (
              <img
                src={proxiedPoster}
                alt={item.title}
                loading="lazy"
                draggable={false}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
              />
            )
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[var(--md-surface-container-high)] to-[var(--md-surface-container-highest)] text-[var(--md-on-surface-variant)]">
              <Film className="h-6 w-6 opacity-70" aria-hidden="true" />
              <span className="px-4 text-center text-xs font-medium line-clamp-1 opacity-75">
                {item.title}
              </span>
            </div>
          )}

          {/* Bottom-right clean duration/year timestamp */}
          {item.durationLabel && !previewActive && (
            <span className="pointer-events-none absolute right-2 bottom-2 z-[5] rounded bg-black/85 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-white">
              {item.durationLabel}
            </span>
          )}

          {/* Sticky Press-and-Hold Preview Layer (stays running after release until scrolled offscreen) */}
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

          {/* Yellow Watch History Progress Bar (shown everywhere when video has recorded progress) */}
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

        <h2 className="mt-2.5 font-display text-sm font-semibold leading-snug text-[var(--md-on-surface)] line-clamp-2 min-h-[2.45rem]">
          {item.title}
        </h2>
      </Link>

      {/* Uniform footer row with unboxed metadata & compact bookmark button */}
      <div className="mt-1.5 flex h-9 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-[var(--md-on-surface-variant)] truncate tabular-nums">
          {metaParts.map((part, idx) => (
            <span key={`${part}-${idx}`} className="inline-flex items-center gap-1.5 shrink-0">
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
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] ${
            isSaved
              ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
              : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-highest)] hover:text-[var(--md-on-surface)]'
          }`}
        >
          {isSaved ? (
            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Bookmark className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </article>
  );
}
