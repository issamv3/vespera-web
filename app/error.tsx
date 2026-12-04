'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import TopAppBar from '@/components/TopAppBar';
import SiteFooter from '@/components/SiteFooter';
import OfflineView from '@/components/OfflineView';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error('Vespera route error:', error);
  }, [error]);

  const msg = (error?.message || '').toLowerCase();
  const isNetworkFailure =
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    msg.includes('network') ||
    msg.includes('fetch') ||
    msg.includes('timeout') ||
    msg.includes('econn') ||
    msg.includes('enotfound') ||
    msg.includes('offline');

  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      <TopAppBar />

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        {isNetworkFailure ? (
          <OfflineView onRetry={reset} />
        ) : (
          <div className="mx-auto flex w-full max-w-lg flex-col items-center px-5 py-12 text-center">
            <img
              src="/illustrations/offline-signal.svg"
              alt="Stream connection error"
              width={260}
              height={180}
              className="h-40 w-auto sm:h-44 select-none"
            />

            <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--md-primary-text)]">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Service Interrupted</span>
            </div>

            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)]">
              Unable to Load Content
            </h1>

            <p className="mt-2.5 text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
              The upstream video feed failed to respond or your connection was interrupted. Please try again in a moment.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={reset}
                className="group/retry inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--md-primary)] px-5 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:brightness-105 active:brightness-115 cursor-pointer"
              >
                <RefreshCw
                  className="h-4 w-4 transition-transform duration-200 group-active/retry:rotate-180"
                  aria-hidden="true"
                />
                <span>Retry</span>
              </button>

              <Link
                href="/"
                className="link-press-gold inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--md-surface-container)] px-5 text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
                <span>Back to Catalog</span>
              </Link>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
