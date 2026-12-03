import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import TopAppBar from '@/components/TopAppBar';
import SiteFooter from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Policies & Terms of Use — Vespera',
  description: 'Platform policies, 18+ eligibility requirements, content guidelines, and terms of use for Vespera.',
};

const POLICY_SECTIONS = [
  {
    title: '01. Adult Audience Eligibility (18+)',
    body: 'Vespera indexes adult-oriented media catalogs. By accessing or browsing this website, you affirm that you are at least 18 years of age (or the age of majority in your jurisdiction) and that viewing adult content is lawful in your location.',
  },
  {
    title: '02. Third-Party Media Indexing',
    body: 'Vespera acts solely as an automated indexing and playback interface for publicly accessible video feeds. We do not host, produce, upload, or store primary video files on our servers; streams are resolved dynamically from upstream sources.',
  },
  {
    title: '03. Content & Copyright (DMCA) Compliance',
    body: 'All indexed titles, performers, and stream descriptors remain the property of their respective copyright owners and upstream distributors. Requests to remove or delist specific URLs should be directed to the originating media host so that upstream indexes update automatically.',
  },
  {
    title: '04. Acceptable Use & Security',
    body: 'Users may not attempt automated scraping abuse, denial-of-service traffic, or circumvention of server-side URL validation safeguards. Playback proxies strictly permit authorized media formats and safe external origins.',
  },
  {
    title: '05. Service Availability',
    body: 'Catalog listings, animated previews, and HLS streams depend on upstream source availability and may change without prior notice. The interface is provided "as is" without warranties of uninterrupted availability.',
  },
];

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--md-surface)] text-[var(--md-on-surface)]">
      <TopAppBar />

      <main className="mx-auto w-full max-w-[1000px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[var(--md-outline-variant)]/55 bg-[var(--md-surface-container-low)] p-6 sm:p-8">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--md-primary-text)]">
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Terms &amp; Policies</span>
          </div>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--md-on-surface)]">
            Platform Policies &amp; Terms of Use
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--md-on-surface-variant)]">
            Effective December 2026 · Usage standards, 18+ eligibility, and content indexing policies.
          </p>

          <div className="mt-6 divide-y divide-[var(--md-outline-variant)]/45 border-t border-[var(--md-outline-variant)]/45">
            {POLICY_SECTIONS.map((section) => (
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
              href="/privacy"
              className="inline-flex h-9 items-center rounded-lg bg-[var(--md-primary)] px-4 text-sm font-semibold text-[var(--md-on-primary)] hover:opacity-90 transition-opacity"
            >
              Read Privacy Policy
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
