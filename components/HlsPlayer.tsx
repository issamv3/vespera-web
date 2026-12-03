'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Keyboard,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  RotateCw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { StreamLink } from '@/lib/types';

interface HlsPlayerProps {
  streamLinks: StreamLink[];
  posterUrl: string | null;
  title: string;
  resolving: boolean;
  resolveError: string | null;
  initialTime?: number;
  onProgress?: (currentTime: number, duration: number) => void;
  onRetryResolve: () => void;
}

interface HlsLevelOption {
  index: number;
  label: string;
  height: number;
}

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const CONTROLS_HIDE_DELAY_MS = 1000;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export default function HlsPlayer({
  streamLinks,
  posterUrl,
  title,
  resolving,
  resolveError,
  initialTime = 0,
  onProgress,
  onRetryResolve,
}: HlsPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draggingRef = useRef(false);
  const restoredResumeRef = useRef(false);
  const pendingQualitySwitchRef = useRef<{ time: number; shouldPlay: boolean } | null>(null);
  const lastReportedTimeRef = useRef(-1);
  const onProgressRef = useRef(onProgress);
  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  const [selectedLinkIndex, setSelectedLinkIndex] = useState(0);
  const safeLinkIndex = selectedLinkIndex < streamLinks.length ? selectedLinkIndex : 0;
  const activeLink = streamLinks[safeLinkIndex] || null;
  const isMp4Source = activeLink?.type === 'MP4';

  const [hlsLevels, setHlsLevels] = useState<HlsLevelOption[]>([]);
  const [selectedHlsLevel, setSelectedHlsLevel] = useState<number>(-1);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [scrubTime, setScrubTime] = useState<number | null>(null);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [ambientGlow, setAmbientGlow] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'main' | 'speed' | 'quality' | 'shortcuts'>('main');
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false);
  const [skipFeedback, setSkipFeedback] = useState<string | null>(null);

  const [hoverTime, setHoverTime] = useState<{ pct: number; time: number } | null>(null);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const proxiedStreamUrl = activeLink
    ? activeLink.type === 'MP4'
      ? `/api/proxy/media?url=${encodeURIComponent(activeLink.url)}&referer=${encodeURIComponent(
          activeLink.referer
        )}`
      : `/api/proxy/hls?url=${encodeURIComponent(activeLink.url)}&referer=${encodeURIComponent(
          activeLink.referer
        )}`
    : null;

  const proxiedPoster = posterUrl
    ? `/api/proxy/image?url=${encodeURIComponent(posterUrl)}`
    : undefined;

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleHideControls = useCallback(
    (forcePlaying?: boolean) => {
      clearHideTimer();
      setControlsVisible(true);
      const playingNow = forcePlaying !== undefined ? forcePlaying : isPlaying;
      if (playingNow && !settingsOpen && !qualityMenuOpen && !draggingRef.current) {
        hideTimerRef.current = setTimeout(() => {
          setControlsVisible(false);
        }, CONTROLS_HIDE_DELAY_MS);
      }
    },
    [clearHideTimer, isPlaying, settingsOpen, qualityMenuOpen]
  );

  useEffect(() => {
    return () => {
      clearHideTimer();
      if (skipToastTimerRef.current) clearTimeout(skipToastTimerRef.current);
    };
  }, [clearHideTimer]);

  const flushProgress = useCallback((ct: number, dur: number) => {
    if (onProgressRef.current) {
      lastReportedTimeRef.current = ct;
      onProgressRef.current(ct, dur);
    }
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !proxiedStreamUrl) return;

    if (!pendingQualitySwitchRef.current) {
      restoredResumeRef.current = false;
    }
    lastReportedTimeRef.current = -1;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (isMp4Source) {
      video.src = proxiedStreamUrl;
      return () => {
        video.removeAttribute('src');
        video.load();
      };
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        maxBufferLength: 35,
      });
      hlsRef.current = hls;

      hls.loadSource(proxiedStreamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        const levels: HlsLevelOption[] = [];
        const seenHeight = new Set<number>();
        data.levels.forEach((lvl, idx) => {
          const height = lvl.height || 0;
          if (height > 0 && !seenHeight.has(height)) {
            seenHeight.add(height);
            levels.push({ index: idx, height, label: `${height}p` });
          } else if (height === 0 && lvl.bitrate) {
            const kbps = Math.round(lvl.bitrate / 1000);
            levels.push({ index: idx, height: kbps, label: `${kbps}k` });
          }
        });
        levels.sort((a, b) => b.height - a.height);
        setHlsLevels(levels);
        setSelectedHlsLevel(-1);
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            setPlaybackError('Stream playback encountered a network error from the upstream host.');
          }
        }
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
        setHlsLevels([]);
        setSelectedHlsLevel(-1);
      };
    }

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = proxiedStreamUrl;
    } else {
      queueMicrotask(() => {
        setPlaybackError('HLS playback is not supported in this browser.');
      });
    }
  }, [proxiedStreamUrl, isMp4Source]);

  useEffect(() => {
    const video = videoRef.current;
    return () => {
      if (video && (video.currentTime > 0 || !video.paused)) {
        flushProgress(video.currentTime || 0, video.duration || 0);
      }
    };
  }, [flushProgress]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.loop = loopEnabled;
    }
  }, [loopEnabled]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      video.play().catch(() => {});
      scheduleHideControls(true);
    } else {
      video.pause();
      clearHideTimer();
      setControlsVisible(true);
    }
  }, [clearHideTimer, scheduleHideControls]);

  const showSkipToast = useCallback((label: string) => {
    setSkipFeedback(label);
    if (skipToastTimerRef.current) clearTimeout(skipToastTimerRef.current);
    skipToastTimerRef.current = setTimeout(() => {
      setSkipFeedback(null);
    }, 650);
  }, []);

  const seekBy = useCallback(
    (delta: number) => {
      const video = videoRef.current;
      if (!video) return;
      const maxDur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration;
      const target = maxDur > 0 ? Math.min(Math.max(0, video.currentTime + delta), maxDur) : Math.max(0, video.currentTime + delta);
      video.currentTime = target;
      setCurrentTime(target);
      flushProgress(target, maxDur || 0);
      showSkipToast(delta > 0 ? `+${delta}s` : `${delta}s`);
      scheduleHideControls();
    },
    [duration, flushProgress, scheduleHideControls, showSkipToast]
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    scheduleHideControls();
  }, [scheduleHideControls]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // Fullscreen denied
    }
  }, []);

  const handleStageTap = useCallback(() => {
    if (settingsOpen || qualityMenuOpen) {
      setSettingsOpen(false);
      setQualityMenuOpen(false);
      setSettingsTab('main');
      scheduleHideControls();
      return;
    }

    const video = videoRef.current;
    if (!controlsVisible) {
      // HUD hidden: reveal controls ONLY, do NOT pause playback
      scheduleHideControls(video ? !video.paused : true);
      return;
    }

    // HUD visible: toggle play/pause
    togglePlay();
  }, [controlsVisible, qualityMenuOpen, scheduleHideControls, settingsOpen, togglePlay]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === ' ' || e.key.toLowerCase() === 'k') {
      e.preventDefault();
      togglePlay();
    } else if (e.key.toLowerCase() === 'j') {
      e.preventDefault();
      seekBy(-10);
    } else if (e.key.toLowerCase() === 'l') {
      e.preventDefault();
      seekBy(10);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      seekBy(-10);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      seekBy(10);
    } else if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      toggleMute();
    } else if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      toggleFullscreen();
    } else if (/^[0-9]$/.test(e.key) && duration > 0) {
      e.preventDefault();
      const target = (parseInt(e.key, 10) / 10) * duration;
      if (videoRef.current) {
        videoRef.current.currentTime = target;
        setCurrentTime(target);
        flushProgress(target, duration);
      }
    }
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackRate(speed);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
    setSettingsTab('main');
    scheduleHideControls();
  };

  const handleSelectLinkQuality = (idx: number) => {
    if (idx === safeLinkIndex) {
      setQualityMenuOpen(false);
      setSettingsTab('main');
      return;
    }
    const v = videoRef.current;
    if (v) {
      pendingQualitySwitchRef.current = {
        time: v.currentTime || currentTime,
        shouldPlay: !v.paused,
      };
    }
    setPlaybackError(null);
    setSelectedLinkIndex(idx);
    setQualityMenuOpen(false);
    setSettingsOpen(false);
    setSettingsTab('main');
    scheduleHideControls();
  };

  const handleSelectHlsQuality = (levelIndex: number) => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
    setSelectedHlsLevel(levelIndex);
    setQualityMenuOpen(false);
    setSettingsOpen(false);
    setSettingsTab('main');
    scheduleHideControls();
  };

  const handleVolumeSlider = (val: number) => {
    const video = videoRef.current;
    setVolume(val);
    setIsMuted(val === 0);
    if (video) {
      video.volume = val;
      video.muted = val === 0;
    }
  };

  const computeTimeFromClientX = (clientX: number): { pct: number; time: number } | null => {
    const bar = progressRef.current;
    if (!bar || !duration) return null;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(Math.max(0, (clientX - rect.left) / rect.width), 1);
    return { pct: ratio * 100, time: ratio * duration };
  };

  const handleSeekPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const calc = computeTimeFromClientX(e.clientX);
    if (!calc) return;
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrubTime(calc.time);
    setHoverTime(calc);
    if (videoRef.current) {
      videoRef.current.currentTime = calc.time;
    }
    scheduleHideControls();
  };

  const handleSeekPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const calc = computeTimeFromClientX(e.clientX);
    if (!calc) return;
    setHoverTime(calc);
    if (draggingRef.current) {
      setScrubTime(calc.time);
      if (videoRef.current) {
        videoRef.current.currentTime = calc.time;
      }
    }
  };

  const handleSeekPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const calc = computeTimeFromClientX(e.clientX);
    if (calc && videoRef.current) {
      videoRef.current.currentTime = calc.time;
      setCurrentTime(calc.time);
      flushProgress(calc.time, videoRef.current.duration || duration);
    } else if (scrubTime !== null) {
      setCurrentTime(scrubTime);
      flushProgress(scrubTime, duration);
    }
    draggingRef.current = false;
    setScrubTime(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    scheduleHideControls();
  };

  const handlePiP = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // PiP unavailable
    }
  };

  const hasMultiLinkQuality = streamLinks.length > 1;
  const hasHlsLevels = !hasMultiLinkQuality && hlsLevels.length > 1;
  const hasMultiQuality = hasMultiLinkQuality || hasHlsLevels;

  const currentQualityLabel = hasMultiLinkQuality
    ? activeLink?.label || `Source ${safeLinkIndex + 1}`
    : hasHlsLevels
      ? selectedHlsLevel === -1
        ? 'Auto'
        : hlsLevels.find((l) => l.index === selectedHlsLevel)?.label || 'Auto'
      : null;

  const displayTime = scrubTime !== null ? scrubTime : currentTime;
  const progressPct = duration > 0 ? Math.min(100, (displayTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;
  const hudVisible = controlsVisible || !isPlaying || settingsOpen || qualityMenuOpen;

  return (
    <div className="relative">
      {ambientGlow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 -z-10 rounded-2xl bg-[radial-gradient(ellipse_at_center,rgba(255,190,26,0.14),transparent_70%)] blur-2xl"
        />
      )}

      {/* Cinema Stage */}
      <div
        ref={containerRef}
        tabIndex={0}
        data-controls-visible={hudVisible ? 'true' : 'false'}
        onKeyDown={handleKeyDown}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' && (Math.abs(e.movementX) > 2 || Math.abs(e.movementY) > 2)) {
            scheduleHideControls();
          }
        }}
        onMouseLeave={() => {
          if (isPlaying && !settingsOpen && !qualityMenuOpen && !draggingRef.current) {
            clearHideTimer();
            setControlsVisible(false);
          }
        }}
        className={`group/player relative aspect-video w-full max-h-[82vh] overflow-hidden bg-black shadow-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--md-primary)] ${
          isFullscreen ? 'rounded-none max-h-none' : 'rounded-xl'
        } ${!hudVisible && isPlaying ? 'cursor-none' : ''}`}
      >
        {proxiedStreamUrl && !playbackError ? (
          <>
            <video
              ref={videoRef}
              poster={proxiedPoster}
              playsInline
              preload="metadata"
              aria-label={`Video player for ${title}`}
              onClick={handleStageTap}
              onDoubleClick={toggleFullscreen}
              onPlay={(e) => {
                setIsPlaying(true);
                scheduleHideControls(true);
                const v = e.currentTarget;
                flushProgress(v.currentTime || 0, v.duration || 0);
              }}
              onPause={(e) => {
                setIsPlaying(false);
                clearHideTimer();
                setControlsVisible(true);
                const v = e.currentTarget;
                flushProgress(v.currentTime || 0, v.duration || 0);
              }}
              onSeeked={(e) => {
                const v = e.currentTarget;
                flushProgress(v.currentTime || 0, v.duration || 0);
              }}
              onEnded={(e) => {
                const v = e.currentTarget;
                flushProgress(v.duration || v.currentTime || 0, v.duration || 0);
              }}
              onWaiting={() => setIsBuffering(true)}
              onPlaying={() => setIsBuffering(false)}
              onCanPlay={() => setIsBuffering(false)}
              onError={() => {
                if (isMp4Source) {
                  setPlaybackError('Direct MP4 stream could not be loaded.');
                }
              }}
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                const dur = v.duration || 0;
                setDuration(dur);
                if (pendingQualitySwitchRef.current) {
                  const { time, shouldPlay } = pendingQualitySwitchRef.current;
                  pendingQualitySwitchRef.current = null;
                  if (time > 0 && (dur === 0 || time < dur)) {
                    v.currentTime = time;
                    setCurrentTime(time);
                  }
                  v.playbackRate = playbackRate;
                  if (shouldPlay) {
                    v.play().catch(() => {});
                  }
                  return;
                }
                if (!restoredResumeRef.current && initialTime > 2 && dur > 0 && initialTime < dur * 0.95) {
                  restoredResumeRef.current = true;
                  v.currentTime = initialTime;
                  setCurrentTime(initialTime);
                }
              }}
              onTimeUpdate={(e) => {
                if (draggingRef.current) return;
                const v = e.currentTarget;
                const ct = v.currentTime || 0;
                const dur = v.duration || 0;
                setCurrentTime(ct);
                if (v.buffered.length > 0) {
                  setBufferedEnd(v.buffered.end(v.buffered.length - 1));
                }
                if (Math.abs(ct - lastReportedTimeRef.current) >= 2) {
                  flushProgress(ct, dur);
                }
              }}
              className="h-full w-full cursor-pointer object-contain"
            />

            {/* Skip Toast Feedback (±10s) */}
            {skipFeedback && (
              <div className="pointer-events-none absolute left-1/2 top-6 z-20 -translate-x-1/2 rounded-lg bg-black/80 px-3 py-1.5 text-xs font-mono font-semibold text-white tabular-nums">
                {skipFeedback}
              </div>
            )}

            {/* Buffering Indicator */}
            {isBuffering && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <Loader2 className="h-11 w-11 animate-spin text-white/90" aria-hidden="true" />
              </div>
            )}

            {/* Borderless Icon-Only YouTube-Style Center Play Icon */}
            {!isPlaying && !isBuffering && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
                aria-label="Play video"
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-16 w-16 items-center justify-center text-white/95 drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)] transition-transform duration-150 hover:scale-110 hover:text-white cursor-pointer"
              >
                <Play className="h-12 w-12 sm:h-14 sm:w-14 fill-current" aria-hidden="true" />
              </button>
            )}

            {/* Borderless Icon-Only Control Bar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className={`absolute inset-x-0 bottom-0 z-20 flex flex-col gap-1 sm:gap-1.5 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-2.5 pt-8 pb-2 sm:px-4 sm:pt-12 sm:pb-3 transition-opacity duration-200 ${
                hudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              {/* Fast & Smooth Pointer-Captured Seekbar */}
              <div
                ref={progressRef}
                role="slider"
                aria-label="Seek video timeline"
                aria-valuemin={0}
                aria-valuemax={Math.round(duration)}
                aria-valuenow={Math.round(displayTime)}
                tabIndex={0}
                onPointerDown={handleSeekPointerDown}
                onPointerMove={handleSeekPointerMove}
                onPointerUp={handleSeekPointerEnd}
                onPointerCancel={handleSeekPointerEnd}
                onPointerLeave={() => {
                  if (!draggingRef.current) setHoverTime(null);
                }}
                className="group/bar relative flex h-5 w-full cursor-pointer items-center touch-none select-none"
              >
                {hoverTime && (
                  <div
                    style={{ left: `${Math.min(94, Math.max(6, hoverTime.pct))}%` }}
                    className="pointer-events-none absolute -top-8 -translate-x-1/2 rounded bg-black/90 px-2 py-0.5 text-[11px] font-mono font-medium tabular-nums text-white"
                  >
                    {formatTime(hoverTime.time)}
                  </div>
                )}
                <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/25 transition-[height] duration-100 group-hover/bar:h-1.5">
                  <div
                    style={{ width: `${bufferedPct}%` }}
                    className="absolute inset-y-0 left-0 bg-white/40"
                  />
                  <div
                    style={{ width: `${progressPct}%` }}
                    className="absolute inset-y-0 left-0 rounded-full bg-[var(--md-primary)]"
                  />
                </div>
                <div
                  style={{ left: `${progressPct}%` }}
                  className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 scale-0 rounded-full bg-[var(--md-primary)] shadow-md transition-transform duration-100 group-hover/bar:scale-100"
                />
              </div>

              {/* Icon-Only Action Controls */}
              <div className="flex items-center justify-between gap-1 sm:gap-2">
                <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="h-5 w-5 fill-current ml-0.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => seekBy(-10)}
                    aria-label="Rewind 10 seconds"
                    title="Rewind 10s (J)"
                    className="flex h-9 shrink-0 items-center justify-center gap-0.5 rounded-lg px-1.5 text-white/90 hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-[17px] w-[17px]" aria-hidden="true" />
                    <span className="text-[10px] font-mono font-semibold tabular-nums">10</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => seekBy(10)}
                    aria-label="Forward 10 seconds"
                    title="Forward 10s (L)"
                    className="flex h-9 shrink-0 items-center justify-center gap-0.5 rounded-lg px-1.5 text-white/90 hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <RotateCw className="h-[17px] w-[17px]" aria-hidden="true" />
                    <span className="text-[10px] font-mono font-semibold tabular-nums">10</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-white/15 transition-colors cursor-pointer"
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="h-[18px] w-[18px]" aria-hidden="true" />
                      ) : volume < 0.5 ? (
                        <Volume1 className="h-[18px] w-[18px]" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-[18px] w-[18px]" aria-hidden="true" />
                      )}
                    </button>
                    <label htmlFor="player-volume-slider" className="sr-only">
                      Volume
                    </label>
                    <input
                      id="player-volume-slider"
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => handleVolumeSlider(parseFloat(e.target.value))}
                      className="hidden sm:block h-1 w-20 cursor-pointer accent-[var(--md-primary)]"
                    />
                  </div>

                  <span className="ml-1 font-mono text-[11px] sm:text-xs tabular-nums text-white/90 whitespace-nowrap">
                    {formatTime(displayTime)} / {formatTime(duration)}
                  </span>
                </div>

                {/* Right Controls */}
                <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                  {hasMultiQuality && currentQualityLabel && (
                    <button
                      type="button"
                      data-testid="player-quality-btn"
                      onClick={() => {
                        setSettingsOpen(false);
                        setQualityMenuOpen((open) => !open);
                      }}
                      aria-expanded={qualityMenuOpen}
                      aria-label={`Select video quality (${currentQualityLabel})`}
                      title={`Quality: ${currentQualityLabel}`}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                        qualityMenuOpen
                          ? 'bg-white/20 text-[var(--md-primary)]'
                          : 'text-white/95 hover:bg-white/15'
                      }`}
                    >
                      <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setQualityMenuOpen(false);
                      setSettingsOpen((open) => !open);
                      setSettingsTab('main');
                    }}
                    aria-expanded={settingsOpen}
                    aria-label="Player settings"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white/95 hover:bg-white/15 transition-transform duration-150 cursor-pointer"
                  >
                    <Settings
                      className={`h-[18px] w-[18px] transition-transform duration-200 ${
                        settingsOpen ? 'rotate-45 text-[var(--md-primary)]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={handlePiP}
                    aria-label="Picture in Picture"
                    className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg text-white/95 hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <PictureInPicture2 className="h-[18px] w-[18px]" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white/95 hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    {isFullscreen ? (
                      <Minimize className="h-[18px] w-[18px]" aria-hidden="true" />
                    ) : (
                      <Maximize className="h-[18px] w-[18px]" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Dedicated Quality Selector Popover (Only when multiple qualities exist) */}
            {hasMultiQuality && qualityMenuOpen && (
              <div
                role="dialog"
                aria-label="Video quality menu"
                onClick={(e) => e.stopPropagation()}
                className="absolute right-2.5 bottom-14 sm:right-4 sm:bottom-16 z-30 w-52 max-w-[calc(100%-1.25rem)] max-h-[calc(100%-4rem)] overflow-y-auto rounded-xl bg-[#14130f]/95 p-1.5 text-white shadow-2xl backdrop-blur-md"
              >
                <div className="border-b border-white/10 px-3 py-2 text-xs font-semibold text-white/90">
                  Stream Quality
                </div>
                <div className="mt-1 flex flex-col gap-0.5">
                  {hasMultiLinkQuality
                    ? streamLinks.map((lnk, idx) => (
                        <button
                          key={`${lnk.url}-${idx}`}
                          type="button"
                          onClick={() => handleSelectLinkQuality(idx)}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                        >
                          <span className="font-medium tabular-nums">
                            {lnk.label || `Source ${idx + 1}`}
                          </span>
                          {safeLinkIndex === idx && (
                            <Check className="h-3.5 w-3.5 text-[var(--md-primary)]" aria-hidden="true" />
                          )}
                        </button>
                      ))
                    : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSelectHlsQuality(-1)}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                        >
                          <span className="font-medium">Auto (Adaptive)</span>
                          {selectedHlsLevel === -1 && (
                            <Check className="h-3.5 w-3.5 text-[var(--md-primary)]" aria-hidden="true" />
                          )}
                        </button>
                        {hlsLevels.map((lvl) => (
                          <button
                            key={lvl.index}
                            type="button"
                            onClick={() => handleSelectHlsQuality(lvl.index)}
                            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                          >
                            <span className="font-medium tabular-nums">{lvl.label}</span>
                            {selectedHlsLevel === lvl.index && (
                              <Check className="h-3.5 w-3.5 text-[var(--md-primary)]" aria-hidden="true" />
                            )}
                          </button>
                        ))}
                      </>
                    )}
                </div>
              </div>
            )}

            {/* YouTube-Style Settings Panel */}
            {settingsOpen && (
              <div
                role="dialog"
                aria-label="Player settings menu"
                onClick={(e) => e.stopPropagation()}
                className="absolute right-2.5 bottom-14 sm:right-4 sm:bottom-16 z-30 w-64 max-w-[calc(100%-1.25rem)] max-h-[calc(100%-4rem)] overflow-y-auto rounded-xl bg-[#14130f]/95 p-1.5 text-white shadow-2xl backdrop-blur-md"
              >
                {settingsTab === 'main' && (
                  <div className="flex flex-col gap-0.5">
                    {hasMultiQuality && currentQualityLabel && (
                      <button
                        type="button"
                        onClick={() => setSettingsTab('quality')}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <SlidersHorizontal className="h-4 w-4 text-[var(--md-primary)]" aria-hidden="true" />
                          <span className="font-medium">Quality</span>
                        </span>
                        <span className="flex items-center gap-1 text-white/70 tabular-nums">
                          <span>{currentQualityLabel}</span>
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSettingsTab('speed')}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Gauge className="h-4 w-4 text-[var(--md-primary)]" aria-hidden="true" />
                        <span className="font-medium">Playback speed</span>
                      </span>
                      <span className="flex items-center gap-1 text-white/70 tabular-nums">
                        <span>{playbackRate === 1 ? 'Normal' : `${playbackRate}x`}</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={loopEnabled}
                      onClick={() => setLoopEnabled((v) => !v)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Repeat className="h-4 w-4 text-[var(--md-primary)]" aria-hidden="true" />
                        <span className="font-medium">Loop video</span>
                      </span>
                      <span
                        className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                          loopEnabled ? 'bg-[var(--md-primary)]' : 'bg-white/25'
                        }`}
                      >
                        <span
                          className={`h-4 w-4 rounded-full transition-transform ${
                            loopEnabled ? 'translate-x-4 bg-black' : 'translate-x-0 bg-white'
                          }`}
                        />
                      </span>
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={ambientGlow}
                      onClick={() => setAmbientGlow((v) => !v)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Sparkles className="h-4 w-4 text-[var(--md-primary)]" aria-hidden="true" />
                        <span className="font-medium">Ambient mode</span>
                      </span>
                      <span
                        className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                          ambientGlow ? 'bg-[var(--md-primary)]' : 'bg-white/25'
                        }`}
                      >
                        <span
                          className={`h-4 w-4 rounded-full transition-transform ${
                            ambientGlow ? 'translate-x-4 bg-black' : 'translate-x-0 bg-white'
                          }`}
                        />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSettingsTab('shortcuts')}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs hover:bg-white/10 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Keyboard className="h-4 w-4 text-[var(--md-primary)]" aria-hidden="true" />
                        <span className="font-medium">Shortcuts</span>
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-white/70" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {settingsTab === 'quality' && hasMultiQuality && (
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => setSettingsTab('main')}
                      className="mb-1 flex items-center gap-2 border-b border-white/10 px-2.5 py-2 text-xs font-semibold text-white hover:bg-white/5 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Quality</span>
                    </button>
                    {hasMultiLinkQuality
                      ? streamLinks.map((lnk, idx) => (
                          <button
                            key={`${lnk.url}-${idx}`}
                            type="button"
                            onClick={() => handleSelectLinkQuality(idx)}
                            className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs hover:bg-white/10 cursor-pointer"
                          >
                            <span className="tabular-nums">{lnk.label || `Source ${idx + 1}`}</span>
                            {safeLinkIndex === idx && (
                              <Check className="h-3.5 w-3.5 text-[var(--md-primary)]" aria-hidden="true" />
                            )}
                          </button>
                        ))
                      : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSelectHlsQuality(-1)}
                            className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs hover:bg-white/10 cursor-pointer"
                          >
                            <span>Auto</span>
                            {selectedHlsLevel === -1 && (
                              <Check className="h-3.5 w-3.5 text-[var(--md-primary)]" aria-hidden="true" />
                            )}
                          </button>
                          {hlsLevels.map((lvl) => (
                            <button
                              key={lvl.index}
                              type="button"
                              onClick={() => handleSelectHlsQuality(lvl.index)}
                              className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs hover:bg-white/10 cursor-pointer"
                            >
                              <span className="tabular-nums">{lvl.label}</span>
                              {selectedHlsLevel === lvl.index && (
                                <Check className="h-3.5 w-3.5 text-[var(--md-primary)]" aria-hidden="true" />
                              )}
                            </button>
                          ))}
                        </>
                      )}
                  </div>
                )}

                {settingsTab === 'speed' && (
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      onClick={() => setSettingsTab('main')}
                      className="mb-1 flex items-center gap-2 border-b border-white/10 px-2.5 py-2 text-xs font-semibold text-white hover:bg-white/5 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Playback speed</span>
                    </button>
                    {SPEED_OPTIONS.map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => handleSpeedChange(spd)}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs hover:bg-white/10 cursor-pointer"
                      >
                        <span className="tabular-nums">{spd === 1 ? 'Normal' : `${spd}x`}</span>
                        {playbackRate === spd && (
                          <Check className="h-3.5 w-3.5 text-[var(--md-primary)]" aria-hidden="true" />
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {settingsTab === 'shortcuts' && (
                  <div className="flex flex-col gap-1.5 pb-1">
                    <button
                      type="button"
                      onClick={() => setSettingsTab('main')}
                      className="flex items-center gap-2 border-b border-white/10 px-2.5 py-2 text-xs font-semibold text-white hover:bg-white/5 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Keyboard shortcuts</span>
                    </button>
                    <div className="space-y-1.5 px-3 py-1 text-[11px] text-white/80">
                      <div className="flex justify-between">
                        <span>Play / Pause</span>
                        <span className="font-mono text-[var(--md-primary)]">Space / K</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Seek ±10s</span>
                        <span className="font-mono text-[var(--md-primary)]">← → / J L</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Jump 0%–90%</span>
                        <span className="font-mono text-[var(--md-primary)]">0 – 9</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Mute / Fullscreen</span>
                        <span className="font-mono text-[var(--md-primary)]">M / F</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="relative flex h-full w-full items-center justify-center">
            {proxiedPoster && (
              <img
                src={proxiedPoster}
                alt={title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover opacity-35"
              />
            )}
            <div className="relative z-10 flex flex-col items-center px-6 text-center">
              {resolving ? (
                <>
                  <Loader2 className="h-10 w-10 animate-spin text-[var(--md-primary)]" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-white">
                    Loading stream...
                  </p>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-9 w-9 text-[var(--md-primary)]" aria-hidden="true" />
                  <p className="mt-2 max-w-md text-sm font-medium text-white">
                    {resolveError || playbackError || 'Unable to load stream for this video.'}
                  </p>
                  <button
                    type="button"
                    onClick={onRetryResolve}
                    className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--md-primary)] px-4 text-xs font-semibold text-[var(--md-on-primary)] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
