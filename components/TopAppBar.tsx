'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark, Compass, Flame, Home, Search, ShieldCheck } from 'lucide-react';

interface TopAppBarProps {
  watchlistCount?: number;
  onFocusSearch?: () => void;
  onGoHome?: () => void;
}

export default function TopAppBar({
  watchlistCount = 0,
  onFocusSearch,
  onGoHome,
}: TopAppBarProps) {
  const pathname = usePathname();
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
    { label: 'Trending', href: '/trending', active: pathname === '/trending', icon: Flame },
    { label: 'Topics', href: '/topics', active: pathname === '/topics', icon: Compass },
    {
      label: watchlistCount > 0 ? `Watchlist (${watchlistCount})` : 'Watchlist',
      shortLabel: 'Saved',
      href: '/watchlist',
      active: pathname === '/watchlist',
      icon: Bookmark,
    },
    {
      label: 'Policies',
      href: '/terms',
      active: pathname === '/terms' || pathname === '/privacy',
      icon: ShieldCheck,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-30 h-14 border-b border-[var(--md-outline-variant)]/70 bg-[var(--md-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          {onGoHome ? (
            <button
              type="button"
              onClick={onGoHome}
              className="font-display text-lg font-bold tracking-tight text-[var(--md-primary-text)] whitespace-nowrap shrink-0 rounded-md px-1 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] cursor-pointer"
            >
              Vespera
            </button>
          ) : (
            <Link
              href="/"
              className="font-display text-lg font-bold tracking-tight text-[var(--md-primary-text)] whitespace-nowrap shrink-0 rounded-md px-1 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]"
            >
              Vespera
            </Link>
          )}

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)] ${
                  item.active
                    ? 'text-[var(--md-primary-text)]'
                    : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                }`}
              >
                <span className="tabular-nums">{item.label}</span>
                {item.active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[9px] h-0.5 bg-[var(--md-primary)]"
                  />
                )}
              </Link>
            ))}
          </nav>

          {/* Zone 3: Uniform primary action */}
          <div className="flex items-center shrink-0">
            {onFocusSearch ? (
              <button
                type="button"
                onClick={onFocusSearch}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--md-primary)] px-3.5 text-sm font-semibold text-[var(--md-on-primary)] transition-opacity duration-150 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Search</span>
              </button>
            ) : (
              <Link
                href="/?focus=search"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--md-primary)] px-3.5 text-sm font-semibold text-[var(--md-on-primary)] transition-opacity duration-150 hover:opacity-90 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-primary)]"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Search</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Thumb Navigation (<=15% sticky budget, auto-hides on scroll down) */}
      <nav
        aria-label="Mobile navigation"
        data-mobile-nav-visible={mobileNavVisible ? 'true' : 'false'}
        className={`md:hidden fixed inset-x-0 bottom-0 z-30 h-14 border-t border-[var(--md-outline-variant)]/70 bg-[var(--md-surface)]/95 backdrop-blur-md transition-transform duration-200 ease-out ${
          mobileNavVisible ? 'translate-y-0' : 'translate-y-full pointer-events-none'
        }`}
      >
        <div className="grid h-full grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={`mobile-${item.href}`}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  item.active
                    ? 'text-[var(--md-primary-text)]'
                    : 'text-[var(--md-on-surface-variant)]'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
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
