export interface NetworkOverlayState {
  isOnline: boolean;
  inFlightApiCount: number;
  showOfflinePage: boolean;
  toastVisible: boolean;
  toastId: number;
}

export type NetworkOverlayAction =
  | { type: 'API_START' }
  | { type: 'API_SUCCESS' }
  | { type: 'API_ABORT_OR_HTTP_ERROR' }
  | { type: 'API_NETWORK_ERROR'; isNavigatorOffline?: boolean }
  | { type: 'BROWSER_OFFLINE' }
  | { type: 'BROWSER_ONLINE' }
  | { type: 'DISMISS_TOAST' }
  | { type: 'RETRY_OFFLINE_PAGE'; isNavigatorOnline?: boolean };

export const OFFLINE_TOAST_DURATION_MS = 4000;

export function createInitialNetworkState(isOnline = true): NetworkOverlayState {
  return {
    isOnline,
    inFlightApiCount: 0,
    showOfflinePage: false,
    toastVisible: false,
    toastId: 0,
  };
}

/**
 * Determines whether a fetch target is an application data API request
 * (e.g. /api/catalog, /api/search, /api/topic, /api/links, /api/video).
 * Media streaming proxies (/api/proxy/*), passive card previews (/api/preview),
 * and Next.js RSC page requests are excluded so watching videos or viewing
 * already-loaded pages never triggers the full-screen offline page.
 */
export function isTrackedApiUrl(
  input: string | URL | { url: string },
  baseOrigin = 'http://localhost:3000'
): boolean {
  let rawUrl = '';
  if (typeof input === 'string') {
    rawUrl = input;
  } else if (input instanceof URL) {
    rawUrl = input.href;
  } else if (input && typeof input.url === 'string') {
    rawUrl = input.url;
  }

  if (!rawUrl) return false;

  try {
    const parsed = new URL(rawUrl, baseOrigin);
    if (parsed.origin !== baseOrigin) return false;
    const path = parsed.pathname;
    if (!path.startsWith('/api/')) return false;
    if (path.startsWith('/api/proxy/')) return false;
    if (path === '/api/preview' || path.startsWith('/api/preview/')) return false;
    return true;
  } catch {
    return false;
  }
}

export function isAbortLikeError(err: unknown, signalAborted = false): boolean {
  if (signalAborted) return true;
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name?: unknown }).name) : '';
  return name === 'AbortError';
}

export function isNetworkDisconnectError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof TypeError) return true;
  const msg =
    err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('internet disconnected')
  );
}

export function networkOverlayReducer(
  state: NetworkOverlayState,
  action: NetworkOverlayAction
): NetworkOverlayState {
  switch (action.type) {
    case 'API_START':
      return {
        ...state,
        inFlightApiCount: state.inFlightApiCount + 1,
      };

    case 'API_SUCCESS':
    case 'API_ABORT_OR_HTTP_ERROR':
      return {
        ...state,
        inFlightApiCount: Math.max(0, state.inFlightApiCount - 1),
      };

    case 'API_NETWORK_ERROR': {
      const nextCount = Math.max(0, state.inFlightApiCount - 1);
      const offline = action.isNavigatorOffline ?? !state.isOnline;
      return {
        ...state,
        isOnline: offline ? false : state.isOnline,
        inFlightApiCount: nextCount,
        showOfflinePage: true,
        toastVisible: false,
      };
    }

    case 'BROWSER_OFFLINE': {
      if (state.inFlightApiCount > 0) {
        return {
          ...state,
          isOnline: false,
          showOfflinePage: true,
          toastVisible: false,
        };
      }
      return {
        ...state,
        isOnline: false,
        toastVisible: true,
        toastId: state.toastId + 1,
      };
    }

    case 'BROWSER_ONLINE':
      return {
        ...state,
        isOnline: true,
        toastVisible: false,
      };

    case 'DISMISS_TOAST':
      if (!state.toastVisible) return state;
      return {
        ...state,
        toastVisible: false,
      };

    case 'RETRY_OFFLINE_PAGE': {
      const online = action.isNavigatorOnline ?? state.isOnline;
      if (!online) {
        return {
          ...state,
          isOnline: false,
        };
      }
      return {
        ...state,
        isOnline: true,
        showOfflinePage: false,
        toastVisible: false,
      };
    }

    default:
      return state;
  }
}
