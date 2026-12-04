import type { Metadata } from 'next';
import Link from 'next/link';
import { Clapperboard, Flame, Home } from 'lucide-react';
import TopAppBar from '@/components/TopAppBar';
import SiteFooter from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: '404 — Page Not Found | Vespera',
  description: 'The requested video or page could not be found on Vespera.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      <TopAppBar />

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-10 text-center">
          <img
            src="/illustrations/not-found.svg"
            alt="404 Page Not Found"
            width={300}
            height={185}
            className="h-44 w-auto sm:h-48 select-none"
          />

          <h1 className="mt-4 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)]">
            Page Not Found
          </h1>

          <p className="mt-2.5 max-w-md text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
            This video, series, or page may have been moved or is no longer available in the catalog.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--md-primary)] px-5 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:brightness-105 active:brightness-115"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              <span>Discover Feed</span>
            </Link>

            <Link
              href="/hentai"
              className="link-press-gold inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--md-surface-container)] px-4 text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]"
            >
              <Clapperboard className="h-4 w-4 text-[var(--md-primary-text)]" aria-hidden="true" />
              <span>Hentai Archive</span>
            </Link>

            <Link
              href="/trending"
              className="link-press-gold inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--md-surface-container)] px-4 text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)]"
            >
              <Flame className="h-4 w-4 text-[var(--md-primary-text)]" aria-hidden="true" />
              <span>Trending</span>
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
