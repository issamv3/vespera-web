import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="border-t border-[var(--md-outline-variant)]/60 bg-[var(--md-surface-container-low)] pt-10 pb-24 md:pb-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              href="/"
              className="font-display text-lg font-bold tracking-tight text-[var(--md-primary-text)]"
            >
              Vespera
            </Link>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[var(--md-on-surface-variant)]">
              Multi-source streaming catalog and theater player indexing BrazzPW and WatchHentai. Watchlists and watch progress stay strictly in your browser.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="text-xs font-semibold text-[var(--md-on-surface)]">Catalog</h3>
              <ul className="mt-3 space-y-2 text-xs text-[var(--md-on-surface-variant)]">
                <li>
                  <Link href="/" className="hover:text-[var(--md-primary-text)] transition-colors">
                    Discover Feed
                  </Link>
                </li>
                <li>
                  <Link href="/trending" className="hover:text-[var(--md-primary-text)] transition-colors">
                    Trending &amp; Charts
                  </Link>
                </li>
                <li>
                  <Link href="/topics" className="hover:text-[var(--md-primary-text)] transition-colors">
                    Topics &amp; Genres
                  </Link>
                </li>
                <li>
                  <Link href="/watchlist" className="hover:text-[var(--md-primary-text)] transition-colors">
                    Watchlist &amp; History
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[var(--md-on-surface)]">Sources</h3>
              <ul className="mt-3 space-y-2 text-xs text-[var(--md-on-surface-variant)]">
                <li>
                  <Link href="/?source=brazzpw" className="hover:text-[var(--md-primary-text)] transition-colors">
                    BrazzPW Feed
                  </Link>
                </li>
                <li>
                  <Link href="/?source=watchhentai" className="hover:text-[var(--md-primary-text)] transition-colors">
                    WatchHentai Archive
                  </Link>
                </li>
                <li>
                  <Link href="/watchlist?tab=history" className="hover:text-[var(--md-primary-text)] transition-colors">
                    Watch History
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[var(--md-on-surface)]">Policies &amp; Privacy</h3>
              <ul className="mt-3 space-y-2 text-xs text-[var(--md-on-surface-variant)]">
                <li>
                  <Link href="/privacy" className="hover:text-[var(--md-primary-text)] transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-[var(--md-primary-text)] transition-colors">
                    Terms &amp; Policies
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-[var(--md-outline-variant)]/40 pt-6 text-xs text-[var(--md-on-surface-variant)] sm:flex-row sm:items-center sm:justify-between">
          <p>Vespera Streaming Catalog · Adult 18+ Indexed Feeds</p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-[var(--md-on-surface)] transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[var(--md-on-surface)] transition-colors">
              Policies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
