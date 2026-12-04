'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Home, RefreshCw, WifiOff } from 'lucide-react';

interface OfflineViewProps {
  onRetry?: () => void;
  showHomeLink?: boolean;
  illustrationSrc?: string;
}

export default function OfflineView({
  onRetry,
  showHomeLink = true,
  illustrationSrc = '/illustrations/offline-signal.svg',
}: OfflineViewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-5 py-12 text-center">
      {!imgFailed ? (
        <img
          src={illustrationSrc}
          alt="No internet connection"
          width={260}
          height={180}
          onError={() => setImgFailed(true)}
          className="h-40 w-auto sm:h-44 select-none"
        />
      ) : (
        <div className="mb-2 flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--md-surface-container)] text-[var(--md-primary-text)]">
          <WifiOff className="h-9 w-9" aria-hidden="true" />
        </div>
      )}

      <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--md-primary-text)]">
        <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Connection Interrupted</span>
      </div>

      <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)]">
        You&apos;re Offline
      </h1>

      <p className="mt-2.5 text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
        It looks like your internet connection dropped. Check your Wi-Fi or mobile data and try again to continue streaming.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRetry || (() => window.location.reload())}
          className="group/retry inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--md-primary)] px-5 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:brightness-105 active:brightness-115 cursor-pointer"
        >
          <RefreshCw
            className="h-4 w-4 transition-transform duration-200 group-active/retry:rotate-180"
            aria-hidden="true"
          />
          <span>Try Again</span>
        </button>

        {showHomeLink && (
          <Link
            href="/"
            className="link-press-gold inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--md-surface-container)] px-5 text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Back to Catalog</span>
          </Link>
        )}
      </div>
    </div>
  );
}
