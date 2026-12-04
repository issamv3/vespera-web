import Link from 'next/link';

export default function SiteFooter() {
  return (
    <footer className="border-t border-[var(--md-outline-variant)]/50 bg-[var(--md-surface)] pt-10 pb-24 md:pb-10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              href="/"
              className="link-press-gold inline-block font-display text-lg font-bold tracking-tight text-[var(--md-primary-text)]"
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
                  <Link href="/" className="link-press-gold inline-block hover:underline underline-offset-4">
                    Discover Feed
                  </Link>
                </li>
                <li>
                  <Link href="/hentai" className="link-press-gold inline-block hover:underline underline-offset-4">
                    Hentai Archive
                  </Link>
                </li>
                <li>
                  <Link href="/trending" className="link-press-gold inline-block hover:underline underline-offset-4">
                    Trending &amp; Charts
                  </Link>
                </li>
                <li>
                  <Link href="/topics" className="link-press-gold inline-block hover:underline underline-offset-4">
                    Topics &amp; Genres
                  </Link>
                </li>
                <li>
                  <Link href="/watchlist" className="link-press-gold inline-block hover:underline underline-offset-4">
                    Watchlist &amp; History
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[var(--md-on-surface)]">Sources</h3>
              <ul className="mt-3 space-y-2 text-xs text-[var(--md-on-surface-variant)]">
                <li>
                  <Link href="/brazz" className="link-press-gold inline-block hover:underline underline-offset-4">
                    BrazzPW Feed
                  </Link>
                </li>
                <li>
                  <Link href="/hentai" className="link-press-gold inline-block hover:underline underline-offset-4">
                    WatchHentai Archive
                  </Link>
                </li>
                <li>
                  <Link href="/hentai/uncensored" className="link-press-gold inline-block hover:underline underline-offset-4">
                    Uncensored Hentai
                  </Link>
                </li>
                <li>
                  <Link href="/watchlist?tab=history" className="link-press-gold inline-block hover:underline underline-offset-4">
                    Watch History
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[var(--md-on-surface)]">Policies &amp; Privacy</h3>
              <ul className="mt-3 space-y-2 text-xs text-[var(--md-on-surface-variant)]">
                <li>
                  <Link href="/privacy" className="link-press-gold inline-block hover:underline underline-offset-4">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="link-press-gold inline-block hover:underline underline-offset-4">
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
            <Link href="/privacy" className="link-press-gold hover:underline underline-offset-4">
              Privacy
            </Link>
            <Link href="/terms" className="link-press-gold hover:underline underline-offset-4">
              Policies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
