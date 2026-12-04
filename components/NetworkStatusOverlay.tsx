'use client';

import { useSyncExternalStore } from 'react';
import OfflineView from './OfflineView';

function subscribeNetworkStatus(callback: () => void) {
  window.addEventListener('offline', callback);
  window.addEventListener('online', callback);
  return () => {
    window.removeEventListener('offline', callback);
    window.removeEventListener('online', callback);
  };
}

function getIsOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export default function NetworkStatusOverlay() {
  const isOffline = useSyncExternalStore(
    subscribeNetworkStatus,
    getIsOffline,
    () => false
  );

  if (!isOffline) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      data-testid="network-offline-overlay"
      className="fixed inset-0 z-[85] flex items-center justify-center bg-[var(--md-surface)]/98 backdrop-blur-md"
    >
      <OfflineView
        showHomeLink={false}
        onRetry={() => {
          if (typeof navigator !== 'undefined' && navigator.onLine) {
            window.location.reload();
          }
        }}
      />
    </div>
  );
}
