'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'motion/react';
import { Bookmark, Clapperboard, Compass, Flame, Home, Moon, Search, Sun, X } from 'lucide-react';
import { useUserPreferences } from '@/lib/prefs';

interface TopAppBarProps {
  watchlistCount?: number;
  searchOpen?: boolean;
  onFocusSearch?: () => void;
  onGoHome?: () => void;
}

export default function TopAppBar({
  watchlistCount,
  searchOpen = false,
  onFocusSearch,
  onGoHome,
}: TopAppBarProps) {
  const pathname = usePathname();
  const { watchlist, theme, toggleTheme } = useUserPreferences();
  const effectiveWatchlistCount = watchlistCount ?? watchlist.length;

  const [mobileNavVisible, setMobileNavVisible] = useState(true);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        const delta = currentY - lastScrollYRef.current;

        if (currentY <= 40) {
          setMobileNavVisible(true);
          lastScrollYRef.current = currentY;
        } else if (delta > 8) {
          setMobileNavVisible(false);
          lastScrollYRef.current = currentY;
        } else if (delta < -6) {
          setMobileNavVisible(true);
          lastScrollYRef.current = currentY;
        }
        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { label: 'Discover', href: '/', active: pathname === '/', icon: Home },
    { label: 'Hentai', href: '/hentai', active: pathname === '/hentai', icon: Clapperboard },
    { label: 'Trending', href: '/trending', active: pathname === '/trending', icon: Flame },
    { label: 'Topics', href: '/topics', active: pathname === '/topics', icon: Compass },
    {
      label: effectiveWatchlistCount > 0 ? `Watchlist (${effectiveWatchlistCount})` : 'Watchlist',
      shortLabel: 'Saved',
      href: '/watchlist',
      active: pathname === '/watchlist',
      icon: Bookmark,
    },
  ];

  const mobileNavItems = navItems.filter((item) => item.href !== '/hentai');

  return (
    <>
      <header className="sticky top-0 z-30 h-14 border-b border-[var(--md-outline-variant)]/60 bg-[var(--md-surface)]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark (soft brightness shift on tap) */}
          {onGoHome ? (
            <button
              type="button"
              onClick={onGoHome}
              className="font-display text-lg font-bold tracking-tight text-[var(--md-primary-text)] whitespace-nowrap shrink-0 rounded-md px-1 py-1 transition-opacity active:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] cursor-pointer"
            >
              Vespera
            </button>
          ) : (
            <Link
              href="/"
              className="font-display text-lg font-bold tracking-tight text-[var(--md-primary-text)] whitespace-nowrap shrink-0 rounded-md px-1 py-1 transition-opacity active:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]"
            >
              Vespera
            </Link>
          )}

          {/* Zone 2: Navigation Links (gold color shift + sliding underline, no shrink) */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`relative inline-flex py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 active:text-[#febc10] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] ${
                  item.active
                    ? 'text-[var(--md-on-surface)] font-semibold'
                    : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                }`}
              >
                <span className="tabular-nums">{item.label}</span>
                {item.active && (
                  <motion.span
                    layoutId="desktop-nav-underline"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[9px] h-0.5 rounded-full bg-[var(--md-primary)]"
                  />
                )}
              </Link>
            ))}
          </nav>

          {/* Zone 3: Icon Actions with Icon-Specific Animations */}
          <div className="flex items-center gap-1 shrink-0">
            {onFocusSearch ? (
              <button
                type="button"
                onClick={onFocusSearch}
                aria-expanded={searchOpen}
                aria-label={searchOpen ? 'Close search' : 'Search catalog'}
                className={`group/search inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] ${
                  searchOpen
                    ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)]'
                    : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] active:text-[#febc10]'
                }`}
              >
                {searchOpen ? (
                  <X className="h-[19px] w-[19px] transition-transform duration-150 group-active/search:rotate-90" aria-hidden="true" />
                ) : (
                  <Search className="h-[19px] w-[19px] transition-transform duration-150 group-active/search:-rotate-12" aria-hidden="true" />
                )}
              </button>
            ) : (
              <Link
                href="/?focus=search"
                aria-label="Search catalog"
                className="group/search inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] active:text-[#febc10] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]"
              >
                <Search className="h-[19px] w-[19px] transition-transform duration-150 group-active/search:-rotate-12" aria-hidden="true" />
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="group/theme inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] active:text-[#febc10] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-[19px] w-[19px] transition-transform duration-200 group-active/theme:rotate-90" aria-hidden="true" />
              ) : (
                <Moon className="h-[19px] w-[19px] transition-transform duration-200 group-active/theme:-rotate-45" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb Navigation (icon lift + gold flash on tap) */}
      <nav
        aria-label="Mobile navigation"
        data-mobile-nav-visible={mobileNavVisible ? 'true' : 'false'}
        className={`md:hidden fixed inset-x-0 bottom-0 z-30 h-14 border-t border-[var(--md-outline-variant)]/60 bg-[var(--md-surface)]/90 backdrop-blur-xl transition-transform duration-200 ease-out ${
          mobileNavVisible ? 'translate-y-0' : 'translate-y-full pointer-events-none'
        }`}
      >
        <div className="grid h-full grid-cols-4">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={`mobile-${item.href}`}
                href={item.href}
                className={`group/nav relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors active:text-[#febc10] ${
                  item.active
                    ? 'text-[var(--md-primary-text)]'
                    : 'text-[var(--md-on-surface-variant)]'
                }`}
              >
                {item.active && (
                  <motion.span
                    layoutId="mobile-nav-indicator"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    aria-hidden="true"
                    className="absolute top-0 h-[2px] w-7 rounded-full bg-[var(--md-primary)]"
                  />
                )}
                <Icon className="h-[19px] w-[19px] transition-transform duration-150 group-active/nav:-translate-y-0.5" aria-hidden="true" />
                <span className="truncate max-w-full px-1">
                  {item.shortLabel || item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
