'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Gauge,
  Keyboard,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  RotateCw,
  Settings,
  SlidersHorizontal,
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
const CONTROLS_HIDE_DELAY_MS = 2200;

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
  const volumeTrackRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draggingRef = useRef(false);
  const volumeDraggingRef = useRef(false);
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
  const [isDraggingSeek, setIsDraggingSeek] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'main' | 'speed' | 'quality' | 'shortcuts'>('main');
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

  const downloadableMp4Link =
    activeLink?.type === 'MP4'
      ? activeLink
      : streamLinks.find((l) => l.type === 'MP4') || null;
  const safeDownloadBase =
    title
      .replace(/[^a-zA-Z0-9._\-\s]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 80) || 'vespera-video';
  const qualitySuffix = downloadableMp4Link?.label
    ? `-${downloadableMp4Link.label.replace(/[^a-zA-Z0-9_-]/g, '')}`
    : '';
  const mp4Filename = `${safeDownloadBase}${qualitySuffix}.mp4`;
  const mp4DownloadHref = downloadableMp4Link
    ? `/api/proxy/media?url=${encodeURIComponent(
        downloadableMp4Link.url
      )}&referer=${encodeURIComponent(
        downloadableMp4Link.referer
      )}&download=1&filename=${encodeURIComponent(mp4Filename)}`
    : null;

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
      if (playingNow && !settingsOpen && !volumeOpen && !draggingRef.current) {
        hideTimerRef.current = setTimeout(() => {
          setControlsVisible(false);
        }, CONTROLS_HIDE_DELAY_MS);
      }
    },
    [clearHideTimer, isPlaying, settingsOpen, volumeOpen]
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
      const target =
        maxDur > 0
          ? Math.min(Math.max(0, video.currentTime + delta), maxDur)
          : Math.max(0, video.currentTime + delta);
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
    if (settingsOpen || volumeOpen) {
      setSettingsOpen(false);
      setVolumeOpen(false);
      setSettingsTab('main');
      scheduleHideControls();
      return;
    }

    const video = videoRef.current;
    if (!controlsVisible) {
      scheduleHideControls(video ? !video.paused : true);
      return;
    }

    togglePlay();
  }, [controlsVisible, scheduleHideControls, settingsOpen, togglePlay, volumeOpen]);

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
      setSettingsOpen(false);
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
    setSettingsOpen(false);
    setSettingsTab('main');
    scheduleHideControls();
  };

  const handleSelectHlsQuality = (levelIndex: number) => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
    setSelectedHlsLevel(levelIndex);
    setSettingsOpen(false);
    setSettingsTab('main');
    scheduleHideControls();
  };

  const applyVolume = (val: number) => {
    const clamped = Math.min(1, Math.max(0, val));
    const video = videoRef.current;
    setVolume(clamped);
    setIsMuted(clamped === 0);
    if (video) {
      video.volume = clamped;
      video.muted = clamped === 0;
    }
  };

  const computeVolumeFromClientY = (clientY: number): number | null => {
    const track = volumeTrackRef.current;
    if (!track) return null;
    const rect = track.getBoundingClientRect();
    if (rect.height <= 0) return null;
    return Math.min(1, Math.max(0, (rect.bottom - clientY) / rect.height));
  };

  const handleVolumePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const val = computeVolumeFromClientY(e.clientY);
    if (val === null) return;
    volumeDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    applyVolume(val);
    scheduleHideControls();
  };

  const handleVolumePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!volumeDraggingRef.current) return;
    const val = computeVolumeFromClientY(e.clientY);
    if (val !== null) {
      applyVolume(val);
    }
  };

  const handleVolumePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!volumeDraggingRef.current) return;
    volumeDraggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    scheduleHideControls();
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
    setIsDraggingSeek(true);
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
    setIsDraggingSeek(false);
    setScrubTime(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    scheduleHideControls();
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
  const effectiveVolumePct = (isMuted ? 0 : volume) * 100;
  const hudVisible = controlsVisible || !isPlaying || settingsOpen || volumeOpen;

  return (
    <div className="relative">
      {/* JW Player 8.6.2 (WatchHentai-Style) Cinema Stage */}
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
          if (!volumeDraggingRef.current) {
            setVolumeOpen(false);
          }
          if (isPlaying && !settingsOpen && !draggingRef.current) {
            clearHideTimer();
            setControlsVisible(false);
          }
        }}
        className={`group/player relative aspect-video w-full overflow-hidden rounded-none bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[#febc10] ${
          !hudVisible && isPlaying ? 'cursor-none' : ''
        }`}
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

            {/* Skip Feedback (±10s) */}
            {skipFeedback && (
              <div className="pointer-events-none absolute left-1/2 top-6 z-20 -translate-x-1/2 rounded-[2px] bg-black/80 px-3 py-1 font-mono text-xs font-semibold text-white tabular-nums">
                {skipFeedback}
              </div>
            )}

            {/* Center Buffering Spinner */}
            {isBuffering && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                <Loader2 className="h-11 w-11 animate-spin text-white/90" aria-hidden="true" />
              </div>
            )}

            {/* JW Player 8 Center Display Play Icon (75x75 borderless hitbox) */}
            {!isPlaying && !isBuffering && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
                aria-label="Play video"
                className="absolute left-1/2 top-1/2 z-10 flex h-14 w-14 sm:h-[75px] sm:w-[75px] -translate-x-1/2 -translate-y-1/2 items-center justify-center text-white/95 drop-shadow-[0_0_20px_rgba(0,0,0,0.45)] transition-transform duration-150 hover:scale-105 active:scale-90 hover:text-white cursor-pointer"
              >
                <Play className="h-9 w-9 sm:h-11 sm:w-11 fill-current" aria-hidden="true" />
              </button>
            )}

            {/* JW8 Controls Backdrop Gradient */}
            <div
              className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 sm:h-56 bg-gradient-to-b from-transparent via-black/40 to-black/60 transition-opacity duration-200 ${
                hudVisible ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* JW8 Bottom Control Bar (max-height 72px: 17px time slider + 44px button row) */}
            <div
              onClick={(e) => e.stopPropagation()}
              className={`absolute inset-x-0 bottom-0 z-20 flex max-h-[72px] flex-col justify-end pb-1 transition-opacity duration-200 ${
                hudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              {/* .jw-slider-time: 17px hit height, 12px horizontal padding, flat 3px->5px rail & white 13px knob */}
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
                className="group/bar relative flex h-[17px] w-full cursor-pointer items-center px-3 touch-none select-none"
              >
                {hoverTime && (
                  <div
                    style={{ left: `${Math.min(95, Math.max(5, hoverTime.pct))}%` }}
                    className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded-[1px] bg-white px-2.5 py-1 text-[10px] font-medium leading-none tabular-nums text-black shadow-md"
                  >
                    {formatTime(hoverTime.time)}
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-white"
                    />
                  </div>
                )}

                <div className="relative h-[3px] w-full bg-white/20 transition-[height] duration-150 group-hover/bar:h-[5px]">
                  <div
                    style={{ width: `${bufferedPct}%` }}
                    className="absolute inset-y-0 left-0 bg-white/40"
                  />
                  <div
                    style={{ width: `${progressPct}%` }}
                    className="absolute inset-y-0 left-0 bg-[#febc10]"
                  />
                  <div
                    style={{ left: `${progressPct}%` }}
                    className={`pointer-events-none absolute top-1/2 h-[13px] w-[13px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(0,0,0,0.4)] transition-transform duration-150 ${
                      isDraggingSeek ? 'scale-100' : 'scale-0 group-hover/bar:scale-100'
                    }`}
                  />
                </div>
              </div>

              {/* .jw-button-container: 44px height, 12px horizontal padding, exact WatchHentai button order */}
              <div className="flex h-[44px] w-full items-center justify-between px-3">
                {/* Left Group: Play/Pause, Rewind 10s, Forward 10s, Elapsed / Duration */}
                <div className="flex min-w-0 items-center">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="flex h-10 w-10 sm:h-[44px] sm:w-[44px] shrink-0 items-center justify-center text-white/90 hover:text-white active:scale-85 transition-transform duration-100 cursor-pointer"
                  >
                    {isPlaying ? (
                      <Pause className="h-[22px] w-[22px] sm:h-6 sm:w-6 fill-current" aria-hidden="true" />
                    ) : (
                      <Play className="h-[22px] w-[22px] sm:h-6 sm:w-6 fill-current" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => seekBy(-10)}
                    aria-label="Rewind 10 seconds"
                    title="Rewind 10s (J)"
                    className="group/rew relative flex h-10 w-10 sm:h-[44px] sm:w-[44px] shrink-0 items-center justify-center text-white/90 hover:text-white active:scale-85 transition-transform duration-100 cursor-pointer"
                  >
                    <RotateCcw className="h-[22px] w-[22px] sm:h-6 sm:w-6 stroke-[1.9] transition-transform duration-150 group-active/rew:-rotate-45" aria-hidden="true" />
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center pt-[2px] text-[8.5px] font-bold leading-none tabular-nums">
                      10
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => seekBy(10)}
                    aria-label="Forward 10 seconds"
                    title="Forward 10s (L)"
                    className="group/fwd relative flex h-10 w-10 sm:h-[44px] sm:w-[44px] shrink-0 items-center justify-center text-white/90 hover:text-white active:scale-85 transition-transform duration-100 cursor-pointer"
                  >
                    <RotateCw className="h-[22px] w-[22px] sm:h-6 sm:w-6 stroke-[1.9] transition-transform duration-150 group-active/fwd:rotate-45" aria-hidden="true" />
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center pt-[2px] text-[8.5px] font-bold leading-none tabular-nums">
                      10
                    </span>
                  </button>

                  <span className="px-2 sm:px-2.5 text-xs font-medium leading-[44px] tabular-nums text-white whitespace-nowrap select-none">
                    {formatTime(displayTime)} / {formatTime(duration)}
                  </span>
                </div>

                {/* Right Group: Volume (with vertical popover), Settings, Fullscreen */}
                <div className="flex shrink-0 items-center">
                  <div
                    className="relative flex items-center"
                    onMouseEnter={() => setVolumeOpen(true)}
                    onMouseLeave={() => {
                      if (!volumeDraggingRef.current) setVolumeOpen(false);
                    }}
                  >
                    <button
                      type="button"
                      onClick={toggleMute}
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                      className="flex h-10 w-10 sm:h-[44px] sm:w-[44px] shrink-0 items-center justify-center text-white/90 hover:text-white active:scale-85 transition-transform duration-100 cursor-pointer"
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="h-[22px] w-[22px] sm:h-6 sm:w-6" aria-hidden="true" />
                      ) : volume < 0.5 ? (
                        <Volume1 className="h-[22px] w-[22px] sm:h-6 sm:w-6" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-[22px] w-[22px] sm:h-6 sm:w-6" aria-hidden="true" />
                      )}
                    </button>

                    {/* JW8 Vertical Volume Popover (88px x 5px rail + 13px white knob) */}
                    {volumeOpen && (
                      <div
                        className="hidden sm:flex absolute bottom-[44px] left-1/2 -translate-x-1/2 flex-col items-center justify-center rounded-[2px] bg-[#1c1c1c]/95 px-3 py-3 shadow-xl z-30"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          ref={volumeTrackRef}
                          role="slider"
                          aria-label="Volume"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={Math.round(effectiveVolumePct)}
                          tabIndex={0}
                          onPointerDown={handleVolumePointerDown}
                          onPointerMove={handleVolumePointerMove}
                          onPointerUp={handleVolumePointerEnd}
                          onPointerCancel={handleVolumePointerEnd}
                          className="relative flex h-[88px] w-4 cursor-pointer items-center justify-center touch-none select-none"
                        >
                          <div className="relative h-full w-[5px] bg-white/20">
                            <div
                              style={{ height: `${effectiveVolumePct}%` }}
                              className="absolute inset-x-0 bottom-0 bg-[#febc10]"
                            />
                            <div
                              style={{ bottom: `${effectiveVolumePct}%` }}
                              className="pointer-events-none absolute left-1/2 h-[13px] w-[13px] -translate-x-1/2 translate-y-1/2 rounded-full bg-white shadow-[0_0_10px_rgba(0,0,0,0.4)]"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {mp4DownloadHref && (
                    <a
                      href={mp4DownloadHref}
                      download={mp4Filename}
                      data-testid="player-download-btn"
                      aria-label={`Download ${downloadableMp4Link?.label || 'MP4'} video`}
                      title={`Download MP4${downloadableMp4Link?.label ? ` (${downloadableMp4Link.label})` : ''}`}
                      className="group/dl flex h-10 w-10 sm:h-[44px] sm:w-[44px] shrink-0 items-center justify-center text-white/90 hover:text-white active:text-[#febc10] transition-colors cursor-pointer"
                    >
                      <Download
                        className="h-[20px] w-[20px] sm:h-[22px] sm:w-[22px] transition-transform duration-150 group-active/dl:translate-y-0.5"
                        aria-hidden="true"
                      />
                    </a>
                  )}

                  <button
                    type="button"
                    data-testid="player-quality-btn"
                    onClick={() => {
                      setVolumeOpen(false);
                      setSettingsOpen((open) => !open);
                      setSettingsTab('main');
                    }}
                    aria-expanded={settingsOpen}
                    aria-label={
                      currentQualityLabel
                        ? `Player settings (Quality: ${currentQualityLabel})`
                        : 'Player settings'
                    }
                    className="relative flex h-10 w-10 sm:h-[44px] sm:w-[44px] shrink-0 items-center justify-center text-white/90 hover:text-white active:scale-85 transition-transform duration-100 cursor-pointer"
                  >
                    <Settings
                      className={`h-[22px] w-[22px] sm:h-6 sm:w-6 transition-transform duration-200 ${
                        settingsOpen ? 'rotate-45 text-white' : ''
                      }`}
                      aria-hidden="true"
                    />
                    {settingsOpen && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-2.5 bottom-0 h-[3px] bg-[#febc10]"
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                    className="flex h-10 w-10 sm:h-[44px] sm:w-[44px] shrink-0 items-center justify-center text-white/90 hover:text-white active:scale-85 transition-transform duration-100 cursor-pointer"
                  >
                    {isFullscreen ? (
                      <Minimize className="h-[22px] w-[22px] sm:h-6 sm:w-6" aria-hidden="true" />
                    ) : (
                      <Maximize className="h-[22px] w-[22px] sm:h-6 sm:w-6" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* JW Player 8 Flat Dark Settings Popover */}
            {settingsOpen && (
              <div
                role="dialog"
                aria-label="Player settings menu"
                onClick={(e) => e.stopPropagation()}
                className="absolute right-3 bottom-[54px] z-30 w-60 max-w-[calc(100%-1.5rem)] max-h-[calc(100%-4.5rem)] overflow-y-auto rounded-[2px] bg-[#1c1c1c]/95 py-1 text-white shadow-2xl"
              >
                {settingsTab === 'main' && (
                  <div className="flex flex-col">
                    {hasMultiQuality && currentQualityLabel && (
                      <button
                        type="button"
                        onClick={() => setSettingsTab('quality')}
                        className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs hover:bg-white/10 active:bg-white/15 cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <SlidersHorizontal className="h-4 w-4 text-[#febc10]" aria-hidden="true" />
                          <span className="font-medium">Quality</span>
                        </span>
                        <span className="flex items-center gap-1 text-white/75 tabular-nums">
                          <span>{currentQualityLabel}</span>
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSettingsTab('speed')}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs hover:bg-white/10 active:bg-white/15 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Gauge className="h-4 w-4 text-[#febc10]" aria-hidden="true" />
                        <span className="font-medium">Playback speed</span>
                      </span>
                      <span className="flex items-center gap-1 text-white/75 tabular-nums">
                        <span>{playbackRate === 1 ? 'Normal' : `${playbackRate}x`}</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={loopEnabled}
                      onClick={() => setLoopEnabled((v) => !v)}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs hover:bg-white/10 active:bg-white/15 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Repeat className="h-4 w-4 text-[#febc10]" aria-hidden="true" />
                        <span className="font-medium">Loop video</span>
                      </span>
                      <span
                        className={`inline-flex h-4 w-8 items-center rounded-full p-0.5 transition-colors ${
                          loopEnabled ? 'bg-[#febc10]' : 'bg-white/25'
                        }`}
                      >
                        <span
                          className={`h-3 w-3 rounded-full transition-transform ${
                            loopEnabled ? 'translate-x-4 bg-black' : 'translate-x-0 bg-white'
                          }`}
                        />
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSettingsTab('shortcuts')}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs hover:bg-white/10 active:bg-white/15 cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Keyboard className="h-4 w-4 text-[#febc10]" aria-hidden="true" />
                        <span className="font-medium">Shortcuts</span>
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-white/75" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {settingsTab === 'quality' && hasMultiQuality && (
                  <div className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => setSettingsTab('main')}
                      className="flex items-center gap-2 border-b border-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/5 cursor-pointer"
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
                            className="flex w-full items-center justify-between px-3.5 py-2 text-xs hover:bg-white/10 cursor-pointer"
                          >
                            <span className="tabular-nums">{lnk.label || `Source ${idx + 1}`}</span>
                            {safeLinkIndex === idx && (
                              <Check className="h-3.5 w-3.5 text-[#febc10]" aria-hidden="true" />
                            )}
                          </button>
                        ))
                      : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSelectHlsQuality(-1)}
                            className="flex w-full items-center justify-between px-3.5 py-2 text-xs hover:bg-white/10 cursor-pointer"
                          >
                            <span>Auto</span>
                            {selectedHlsLevel === -1 && (
                              <Check className="h-3.5 w-3.5 text-[#febc10]" aria-hidden="true" />
                            )}
                          </button>
                          {hlsLevels.map((lvl) => (
                            <button
                              key={lvl.index}
                              type="button"
                              onClick={() => handleSelectHlsQuality(lvl.index)}
                              className="flex w-full items-center justify-between px-3.5 py-2 text-xs hover:bg-white/10 cursor-pointer"
                            >
                              <span className="tabular-nums">{lvl.label}</span>
                              {selectedHlsLevel === lvl.index && (
                                <Check className="h-3.5 w-3.5 text-[#febc10]" aria-hidden="true" />
                              )}
                            </button>
                          ))}
                        </>
                      )}
                  </div>
                )}

                {settingsTab === 'speed' && (
                  <div className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => setSettingsTab('main')}
                      className="flex items-center gap-2 border-b border-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/5 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Playback speed</span>
                    </button>
                    {SPEED_OPTIONS.map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => handleSpeedChange(spd)}
                        className="flex w-full items-center justify-between px-3.5 py-2 text-xs hover:bg-white/10 cursor-pointer"
                      >
                        <span className="tabular-nums">{spd === 1 ? 'Normal' : `${spd}x`}</span>
                        {playbackRate === spd && (
                          <Check className="h-3.5 w-3.5 text-[#febc10]" aria-hidden="true" />
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {settingsTab === 'shortcuts' && (
                  <div className="flex flex-col gap-1.5 pb-1.5">
                    <button
                      type="button"
                      onClick={() => setSettingsTab('main')}
                      className="flex items-center gap-2 border-b border-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/5 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Keyboard shortcuts</span>
                    </button>
                    <div className="space-y-1.5 px-3.5 py-1 text-[11px] text-white/85">
                      <div className="flex justify-between">
                        <span>Play / Pause</span>
                        <span className="font-mono text-[#febc10]">Space / K</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Seek ±10s</span>
                        <span className="font-mono text-[#febc10]">← → / J L</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Jump 0%–90%</span>
                        <span className="font-mono text-[#febc10]">0 – 9</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Mute / Fullscreen</span>
                        <span className="font-mono text-[#febc10]">M / F</span>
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
                  <Loader2 className="h-10 w-10 animate-spin text-[#febc10]" aria-hidden="true" />
                  <p className="mt-3 text-sm font-medium text-white">
                    Loading stream...
                  </p>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-9 w-9 text-[#febc10]" aria-hidden="true" />
                  <p className="mt-2 max-w-md text-sm font-medium text-white">
                    {resolveError || playbackError || 'Unable to load stream for this video.'}
                  </p>
                  <button
                    type="button"
                    onClick={onRetryResolve}
                    className="mt-4 inline-flex h-9 items-center gap-2 rounded-[2px] bg-[#febc10] px-4 text-xs font-semibold text-black active:scale-95 transition-transform cursor-pointer"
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
