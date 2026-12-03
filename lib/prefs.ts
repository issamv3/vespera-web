'use client';

import { useEffect, useMemo, useSyncExternalStore } from 'react';
import type { SourceId, VideoCardItem, WatchHistoryEntry } from './types';
import { normalizeVideoKey } from './url-safety';

const WATCHLIST_STORAGE_KEY = 'vespera_watchlist_v1';
const HISTORY_STORAGE_KEY = 'vespera_history_v1';
const THEME_STORAGE_KEY = 'vespera_theme_v1';
const SOURCE_STORAGE_KEY = 'vespera_source_v1';
const PREF_EVENT = 'vespera-prefs-change';
const MAX_HISTORY_ENTRIES = 80;

function subscribePrefs(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(PREF_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(PREF_EVENT, callback);
  };
}

function getWatchlistRaw(): string {
  return localStorage.getItem(WATCHLIST_STORAGE_KEY) || '[]';
}

function getHistoryRaw(): string {
  return localStorage.getItem(HISTORY_STORAGE_KEY) || '[]';
}

function getThemeRaw(): 'dark' | 'light' {
  const val = localStorage.getItem(THEME_STORAGE_KEY);
  return val === 'light' ? 'light' : 'dark';
}

function getSourceRaw(): SourceId {
  const val = localStorage.getItem(SOURCE_STORAGE_KEY);
  return val === 'watchhentai' ? 'watchhentai' : 'brazzpw';
}

export function buildWatchHref(videoUrl: string, episodeUrl?: string | null): string {
  const params = new URLSearchParams({ url: videoUrl });
  if (episodeUrl && episodeUrl !== videoUrl) {
    params.set('ep', episodeUrl);
  }
  return `/watch?${params.toString()}`;
}

export function computeWatchProgress(currentTime: number, duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) {
    return currentTime > 0 ? 0.05 : 0;
  }
  if (!Number.isFinite(currentTime) || currentTime <= 0) return 0;
  const ratio = Math.min(1, Math.max(0, currentTime / duration));
  return ratio > 0 && ratio < 0.03 ? 0.03 : ratio;
}

export function writeWatchProgress(
  item: VideoCardItem,
  currentTime: number,
  duration: number,
  episodeUrl?: string | null,
  episodeTitle?: string | null
): void {
  if (typeof window === 'undefined' || !item?.url) return;
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY) || '[]';
    const parsed = JSON.parse(raw);
    const list: WatchHistoryEntry[] = Array.isArray(parsed) ? parsed : [];
    const targetKey = normalizeVideoKey(item.url);
    const existing = list.find((e) => normalizeVideoKey(e.item.url) === targetKey);
    const computed = computeWatchProgress(currentTime, duration);
    const nextProgress =
      computed > 0 ? computed : existing ? Math.max(existing.progress, 0.04) : 0.04;

    const entry: WatchHistoryEntry = {
      item,
      currentTime: currentTime > 0 ? currentTime : existing?.currentTime || 0,
      duration: duration > 0 ? duration : existing?.duration || 0,
      progress: Math.min(1, Math.max(0.03, nextProgress)),
      updatedAt: Date.now(),
      episodeUrl: episodeUrl !== undefined ? episodeUrl : existing?.episodeUrl || null,
      episodeTitle: episodeTitle !== undefined ? episodeTitle : existing?.episodeTitle || null,
    };

    const filtered = list.filter((e) => normalizeVideoKey(e.item.url) !== targetKey);
    const next = [entry, ...filtered].slice(0, MAX_HISTORY_ENTRIES);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(PREF_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function useUserPreferences() {
  const watchlistRaw = useSyncExternalStore(subscribePrefs, getWatchlistRaw, () => '[]');
  const historyRaw = useSyncExternalStore(subscribePrefs, getHistoryRaw, () => '[]');
  const theme = useSyncExternalStore(subscribePrefs, getThemeRaw, () => 'dark' as const);
  const preferredSource = useSyncExternalStore(subscribePrefs, getSourceRaw, () => 'brazzpw' as const);

  const watchlist = useMemo<VideoCardItem[]>(() => {
    try {
      const parsed = JSON.parse(watchlistRaw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [watchlistRaw]);

  const history = useMemo<WatchHistoryEntry[]>(() => {
    try {
      const parsed = JSON.parse(historyRaw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [historyRaw]);

  const watchlistUrls = useMemo(
    () => new Set(watchlist.map((item) => normalizeVideoKey(item.url))),
    [watchlist]
  );

  const historyByUrl = useMemo(() => {
    const map = new Map<string, WatchHistoryEntry>();
    for (const entry of history) {
      if (entry?.item?.url) {
        map.set(normalizeVideoKey(entry.item.url), entry);
      }
    }
    return map;
  }, [history]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const getProgressForUrl = (url: string): number => {
    const entry = historyByUrl.get(normalizeVideoKey(url));
    return entry ? entry.progress : 0;
  };

  const getHistoryEntry = (url: string): WatchHistoryEntry | undefined => {
    return historyByUrl.get(normalizeVideoKey(url));
  };

  const isSavedUrl = (url: string): boolean => {
    return watchlistUrls.has(normalizeVideoKey(url));
  };

  const toggleSave = (item: VideoCardItem) => {
    const targetKey = normalizeVideoKey(item.url);
    const exists = watchlist.some((x) => normalizeVideoKey(x.url) === targetKey);
    const next = exists
      ? watchlist.filter((x) => normalizeVideoKey(x.url) !== targetKey)
      : [item, ...watchlist];
    try {
      localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const clearWatchlist = () => {
    try {
      localStorage.setItem(WATCHLIST_STORAGE_KEY, '[]');
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const removeHistoryItem = (url: string) => {
    const targetKey = normalizeVideoKey(url);
    const next = history.filter((e) => normalizeVideoKey(e.item.url) !== targetKey);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const clearHistory = () => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, '[]');
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const setPreferredSource = (source: SourceId) => {
    try {
      localStorage.setItem(SOURCE_STORAGE_KEY, source);
      window.dispatchEvent(new Event(PREF_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  return {
    watchlist,
    watchlistUrls,
    history,
    historyByUrl,
    theme,
    preferredSource,
    getProgressForUrl,
    getHistoryEntry,
    isSavedUrl,
    toggleSave,
    clearWatchlist,
    removeHistoryItem,
    clearHistory,
    toggleTheme,
    setPreferredSource,
  };
}
