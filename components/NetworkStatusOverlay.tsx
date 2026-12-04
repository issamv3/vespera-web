'use client';

import { useEffect, useReducer, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { WifiOff } from 'lucide-react';
import {
  OFFLINE_TOAST_DURATION_MS,
  createInitialNetworkState,
  isAbortLikeError,
  isNetworkDisconnectError,
  isTrackedApiUrl,
  networkOverlayReducer,
} from '@/lib/network-status';
import OfflineView from './OfflineView';

export default function NetworkStatusOverlay() {
  const [state, dispatch] = useReducer(
    networkOverlayReducer,
    true,
    createInitialNetworkState
  );
  const [cachedIllustrationUrl, setCachedIllustrationUrl] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    let objectUrl: string | null = null;
    let cancelled = false;

    fetch('/illustrations/offline-signal.svg')
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => {
        if (!blob || cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setCachedIllustrationUrl(objectUrl);
      })
      .catch(() => {
        // Fallback handled in OfflineView
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, []);

  useEffect(() => {
    const onOffline = () => {
      dispatch({ type: 'BROWSER_OFFLINE' });
    };

    const onOnline = () => {
      dispatch({ type: 'BROWSER_ONLINE' });
    };

    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    const originalFetch = window.fetch;
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const tracked = isTrackedApiUrl(input, window.location.origin);
      if (!tracked) {
        return Reflect.apply(originalFetch, window, [input, init]);
      }

      const signal =
        init?.signal ?? (input instanceof Request ? input.signal : undefined);

      dispatch({ type: 'API_START' });
      try {
        const response = await Reflect.apply(originalFetch, window, [input, init]);
        dispatch({ type: 'API_SUCCESS' });
        return response;
      } catch (err) {
        if (isAbortLikeError(err, Boolean(signal?.aborted))) {
          dispatch({ type: 'API_ABORT_OR_HTTP_ERROR' });
        } else {
          const navOffline =
            typeof navigator !== 'undefined' && navigator.onLine === false;
          if (navOffline || isNetworkDisconnectError(err)) {
            dispatch({
              type: 'API_NETWORK_ERROR',
              isNavigatorOffline: navOffline,
            });
          } else {
            dispatch({ type: 'API_ABORT_OR_HTTP_ERROR' });
          }
        }
        throw err;
      }
    };

    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      window.fetch = originalFetch;
    };
  }, []);

  useEffect(() => {
    if (!state.toastVisible) return;
    const timer = setTimeout(() => {
      dispatch({ type: 'DISMISS_TOAST' });
    }, OFFLINE_TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [state.toastVisible, state.toastId]);

  return (
    <>
      {state.showOfflinePage && (
        <div
          role="alert"
          aria-live="assertive"
          data-testid="network-offline-overlay"
          className="fixed inset-0 z-[85] flex items-center justify-center bg-[var(--md-surface)]/98 backdrop-blur-md"
        >
          <OfflineView
            showHomeLink={false}
            illustrationSrc={cachedIllustrationUrl}
            onRetry={() => {
              const online =
                typeof navigator !== 'undefined' && navigator.onLine !== false;
              dispatch({
                type: 'RETRY_OFFLINE_PAGE',
                isNavigatorOnline: online,
              });
              if (online) {
                window.location.reload();
              }
            }}
          />
        </div>
      )}

      <AnimatePresence>
        {!state.showOfflinePage && state.toastVisible && (
          <motion.div
            key={state.toastId}
            role="status"
            aria-live="polite"
            data-testid="network-offline-toast"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="pointer-events-none fixed inset-x-0 bottom-16 md:bottom-6 z-[80] flex justify-center px-4"
          >
            <div className="inline-flex items-center gap-2.5 rounded-xl border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-high)]/95 px-4 py-2.5 text-xs sm:text-sm font-medium text-[var(--md-on-surface)] shadow-[0_12px_36px_rgba(0,0,0,0.45)] backdrop-blur-md">
              <WifiOff
                className="h-4 w-4 shrink-0 text-[var(--md-primary-text)]"
                aria-hidden="true"
              />
              <span>Internet connection lost</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
