'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { PROGRESS_DONE_EVENT, PROGRESS_START_EVENT } from '@/lib/progress';

function TopProgressBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() || ''}`;

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  const trickleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeNavRef = useRef(false);
  const prevRouteKeyRef = useRef(routeKey);

  const clearTimers = useCallback(() => {
    if (trickleTimerRef.current) {
      clearInterval(trickleTimerRef.current);
      trickleTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (safetyTimerRef.current) {
      clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const finish = useCallback(() => {
    activeNavRef.current = false;
    clearTimers();
    setProgress(100);
    hideTimerRef.current = setTimeout(() => {
      setVisible(false);
      safetyTimerRef.current = setTimeout(() => {
        setProgress(0);
      }, 220);
    }, 180);
  }, [clearTimers]);

  const start = useCallback(() => {
    clearTimers();
    setVisible(true);
    setProgress((prev) => (prev > 12 && prev < 90 ? prev : 16));

    trickleTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = Math.max(1.5, (89 - prev) * 0.16);
        return Math.min(88, Number((prev + step).toFixed(1)));
      });
    }, 160);

    safetyTimerRef.current = setTimeout(() => {
      finish();
    }, 12000);
  }, [clearTimers, finish]);

  // Finish automatically when App Router route or query finishes updating
  useEffect(() => {
    if (prevRouteKeyRef.current !== routeKey) {
      prevRouteKeyRef.current = routeKey;
      if (activeNavRef.current) {
        queueMicrotask(() => finish());
      }
    }
  }, [routeKey, finish]);

  // Listen in capture phase so Next.js <Link> SPA clicks (which call preventDefault) still start the bar
  useEffect(() => {
    const onStart = () => start();
    const onDone = () => finish();

    const onDocumentClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as Element | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;
      if (anchor.closest('[data-hold-triggered="true"]')) return;

      const rawHref = anchor.getAttribute('href') || '';
      if (!rawHref.startsWith('/') || rawHref.startsWith('//')) return;

      try {
        const dest = new URL(anchor.href, window.location.href);
        const current = new URL(window.location.href);
        if (dest.origin !== current.origin) return;
        if (dest.pathname === current.pathname && dest.search === current.search) return;

        activeNavRef.current = true;
        start();
      } catch {
        // Ignore malformed URLs
      }
    };

    window.addEventListener(PROGRESS_START_EVENT, onStart);
    window.addEventListener(PROGRESS_DONE_EVENT, onDone);
    document.addEventListener('click', onDocumentClick, true);

    return () => {
      window.removeEventListener(PROGRESS_START_EVENT, onStart);
      window.removeEventListener(PROGRESS_DONE_EVENT, onDone);
      document.removeEventListener('click', onDocumentClick, true);
      clearTimers();
    };
  }, [start, finish, clearTimers]);

  return (
    <div
      aria-hidden="true"
      data-testid="top-progress-bar"
      className={`pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        style={{ width: `${progress}%` }}
        className={`h-full bg-[#febc10] ${
          visible ? 'transition-[width] duration-150 ease-out' : ''
        }`}
      />
    </div>
  );
}

export default function TopProgressBar() {
  return (
    <Suspense fallback={null}>
      <TopProgressBarInner />
    </Suspense>
  );
}
