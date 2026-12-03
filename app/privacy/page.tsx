import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import TopAppBar from '@/components/TopAppBar';
import SiteFooter from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Privacy Policy — Vespera',
  description: 'How Vespera handles local preferences, stateless stream requests, and user privacy.',
};

const PRIVACY_SECTIONS = [
  {
    title: '01. Zero Account & Tracking Policy',
    body: 'Vespera operates without user registration, login profiles, advertising trackers, or cross-site analytics cookies. You can browse catalogs, search topics, and stream videos anonymously without submitting personal details.',
  },
  {
    title: '02. Local Browser Storage Only',
    body: 'Preferences you explicitly configure—such as items saved to your Watchlist, local playback history and resume progress, source preference, and your Light or Dark theme selection—are stored strictly inside your own browser via localStorage. This data is never uploaded to a remote database and can be cleared anytime from your browser or Watchlist controls.',
  },
  {
    title: '03. Stateless Media & Stream Proxying',
    body: 'To deliver video thumbnails, animated previews, adaptive HLS streams, and MP4 feeds smoothly inside the browser player without third-party CORS failures, Vespera relays media requests through stateless server endpoints. Requests are strictly validated against safe external host rules and are not retained in user-identifiable logs.',
  },
  {
    title: '04. Third-Party Content Sources',
    body: 'Catalog listings, video metadata, and stream manifests are indexed in real time from external upstream providers (including BrazzPW and WatchHentai). Vespera does not control the privacy practices of external media hosts once accessed directly outside this interface.',
  },
  {
    title: '05. Policy Updates',
    body: 'This Privacy Policy may be updated periodically to reflect technical refinements or compliance adjustments. Continued use of Vespera indicates acceptance of the current version.',
  },
];

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      <TopAppBar />

      <main className="mx-auto w-full max-w-[1000px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[var(--md-outline-variant)]/55 bg-[var(--md-surface-container-low)] p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--md-primary-text)]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Privacy Policy</span>
          </div>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)]">
            Your Privacy on Vespera
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
            Effective December 2026 · Designed for private, account-free media browsing.
          </p>

          <div className="mt-6 divide-y divide-[var(--md-outline-variant)]/45 border-t border-[var(--md-outline-variant)]/45">
            {PRIVACY_SECTIONS.map((section) => (
              <section key={section.title} className="py-5">
                <h2 className="font-display text-base sm:text-lg font-semibold text-[var(--md-on-surface)]">
                  {section.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[var(--md-outline-variant)]/45 pt-5">
            <Link
              href="/terms"
              className="inline-flex h-9 items-center rounded-lg bg-[var(--md-primary)] px-4 text-sm font-semibold text-[var(--md-on-primary)] hover:opacity-90 transition-opacity"
            >
              Read Terms &amp; Policies
            </Link>
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-lg border border-[var(--md-outline-variant)] bg-[var(--md-surface)] px-4 text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] transition-colors"
            >
              Back to Catalog
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
