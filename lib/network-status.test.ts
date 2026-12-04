import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialNetworkState,
  isAbortLikeError,
  isNetworkDisconnectError,
  isTrackedApiUrl,
  networkOverlayReducer,
} from './network-status';

test('isTrackedApiUrl tracks app data API routes and excludes media proxies and page routes', () => {
  const origin = 'http://localhost:3000';

  assert.equal(isTrackedApiUrl('/api/catalog?category=0&page=1', origin), true);
  assert.equal(isTrackedApiUrl('/api/search?q=test&source=brazzpw', origin), true);
  assert.equal(isTrackedApiUrl('/api/topic?source=brazzpw', origin), true);
  assert.equal(isTrackedApiUrl('/api/links?data=https%3A%2F%2Fexample.com', origin), true);
  assert.equal(isTrackedApiUrl('/api/video?url=https%3A%2F%2Fexample.com', origin), true);
  assert.equal(isTrackedApiUrl('http://localhost:3000/api/catalog?page=2', origin), true);
  assert.equal(isTrackedApiUrl(new URL('http://localhost:3000/api/search?q=abc'), origin), true);

  // Media proxies (video playback & poster images) must never trigger offline page
  assert.equal(isTrackedApiUrl('/api/proxy/hls?url=https%3A%2F%2Fcdn.example%2Fmaster.m3u8', origin), false);
  assert.equal(isTrackedApiUrl('/api/proxy/media?url=https%3A%2F%2Fcdn.example%2Fvideo.mp4', origin), false);
  assert.equal(isTrackedApiUrl('/api/proxy/image?url=https%3A%2F%2Fcdn.example%2Fposter.jpg', origin), false);

  // Passive hover previews and Next.js RSC / external fetches must not trigger offline page
  assert.equal(isTrackedApiUrl('/api/preview?postId=123', origin), false);
  assert.equal(isTrackedApiUrl('/trending?_rsc=abc123', origin), false);
  assert.equal(isTrackedApiUrl('https://external.example.com/api/catalog', origin), false);
});

test('offline event without active API request shows subtle toast only, never full offline page', () => {
  let state = createInitialNetworkState(true);

  state = networkOverlayReducer(state, { type: 'BROWSER_OFFLINE' });
  assert.equal(state.isOnline, false);
  assert.equal(state.showOfflinePage, false);
  assert.equal(state.toastVisible, true);
  assert.equal(state.toastId, 1);

  state = networkOverlayReducer(state, { type: 'DISMISS_TOAST' });
  assert.equal(state.showOfflinePage, false);
  assert.equal(state.toastVisible, false);
});

test('offline event during an in-flight API request shows full offline page and hides toast', () => {
  let state = createInitialNetworkState(true);

  state = networkOverlayReducer(state, { type: 'API_START' });
  assert.equal(state.inFlightApiCount, 1);

  state = networkOverlayReducer(state, { type: 'BROWSER_OFFLINE' });
  assert.equal(state.showOfflinePage, true);
  assert.equal(state.toastVisible, false);

  // Request rejects after offline event
  state = networkOverlayReducer(state, { type: 'API_NETWORK_ERROR', isNavigatorOffline: true });
  assert.equal(state.inFlightApiCount, 0);
  assert.equal(state.showOfflinePage, true);
  assert.equal(state.toastVisible, false);
});

test('API request failing with network error while already offline triggers full offline page', () => {
  let state = createInitialNetworkState(true);

  // First user goes offline while idle -> only subtle toast
  state = networkOverlayReducer(state, { type: 'BROWSER_OFFLINE' });
  assert.equal(state.showOfflinePage, false);
  assert.equal(state.toastVisible, true);

  // Toast auto-dismisses
  state = networkOverlayReducer(state, { type: 'DISMISS_TOAST' });
  assert.equal(state.toastVisible, false);

  // User then initiates an API request while offline -> fails with network error -> shows offline page
  state = networkOverlayReducer(state, { type: 'API_START' });
  state = networkOverlayReducer(state, { type: 'API_NETWORK_ERROR', isNavigatorOffline: true });
  assert.equal(state.showOfflinePage, true);
  assert.equal(state.toastVisible, false);
});

test('aborted API requests and HTTP errors do not trigger offline page', () => {
  let state = createInitialNetworkState(true);

  state = networkOverlayReducer(state, { type: 'API_START' });
  state = networkOverlayReducer(state, { type: 'API_ABORT_OR_HTTP_ERROR' });
  assert.equal(state.inFlightApiCount, 0);
  assert.equal(state.showOfflinePage, false);
  assert.equal(state.toastVisible, false);

  assert.equal(isAbortLikeError(new DOMException('Aborted', 'AbortError')), true);
  assert.equal(isAbortLikeError(new Error('Other'), true), true);
  assert.equal(isAbortLikeError(new TypeError('Failed to fetch'), false), false);
  assert.equal(isNetworkDisconnectError(new TypeError('Failed to fetch')), true);
});

test('online event hides toast and retry clears offline page only when back online', () => {
  let state = createInitialNetworkState(true);

  state = networkOverlayReducer(state, { type: 'BROWSER_OFFLINE' });
  assert.equal(state.toastVisible, true);
  state = networkOverlayReducer(state, { type: 'BROWSER_ONLINE' });
  assert.equal(state.toastVisible, false);
  assert.equal(state.isOnline, true);

  state = networkOverlayReducer(state, { type: 'API_START' });
  state = networkOverlayReducer(state, { type: 'API_NETWORK_ERROR', isNavigatorOffline: true });
  assert.equal(state.showOfflinePage, true);

  // Retry while still offline keeps offline page open
  state = networkOverlayReducer(state, { type: 'RETRY_OFFLINE_PAGE', isNavigatorOnline: false });
  assert.equal(state.showOfflinePage, true);

  // Retry when back online closes offline page
  state = networkOverlayReducer(state, { type: 'RETRY_OFFLINE_PAGE', isNavigatorOnline: true });
  assert.equal(state.showOfflinePage, false);
});
