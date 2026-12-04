'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  hasNext: boolean;
  loading: boolean;
  onPageChange: (nextPage: number) => void;
}

function buildPageWindow(current: number, total: number): (number | 'ellipsis')[] {
  const safeTotal = Math.max(current, total, 1);
  if (safeTotal <= 7) {
    return Array.from({ length: safeTotal }, (_, i) => i + 1);
  }

  const pages: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(safeTotal - 1, current + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (end < safeTotal - 1) pages.push('ellipsis');
  pages.push(safeTotal);

  return pages;
}

export default function PaginationBar({
  page,
  totalPages,
  hasNext,
  loading,
  onPageChange,
}: PaginationBarProps) {
  if (totalPages <= 1 && !hasNext && page === 1) return null;

  const effectiveTotal = Math.max(totalPages, hasNext ? page + 1 : page);
  const windowItems = buildPageWindow(page, effectiveTotal);

  return (
    <nav
      aria-label="Catalog pagination"
      className="mx-auto flex max-w-[1440px] items-center justify-center gap-2 sm:gap-2.5 px-4 pt-4 pb-16 sm:px-6 lg:px-8"
    >
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1 || loading}
        className="group/prev inline-flex h-10 items-center gap-1 rounded-lg bg-[var(--md-surface-container)] px-3.5 text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] active:text-[#febc10] disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
      >
        <ChevronLeft className="h-4 w-4 transition-transform duration-150 group-active/prev:-translate-x-1" aria-hidden="true" />
        <span>Prev</span>
      </button>

      {/* Compact page indicator on mobile; full page strip on sm+ */}
      <span className="sm:hidden px-2.5 text-xs font-semibold tabular-nums text-[var(--md-on-surface-variant)]">
        {page} / {effectiveTotal}
      </span>

      <div className="hidden sm:flex items-center justify-center gap-1">
        {windowItems.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="px-2 text-sm text-[var(--md-on-surface-variant)] select-none"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              disabled={loading}
              aria-label={`Go to page ${entry}`}
              aria-current={entry === page ? 'page' : undefined}
              className={`inline-flex h-10 min-w-[40px] items-center justify-center rounded-lg px-2.5 text-sm font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                entry === page
                  ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)] font-semibold'
                  : 'text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container)] hover:text-[var(--md-on-surface)] active:text-[#febc10]'
              }`}
            >
              {entry}
            </button>
          )
        )}
      </div>

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={!hasNext || loading}
        className="group/next inline-flex h-10 items-center gap-1 rounded-lg bg-[var(--md-primary)] px-4 text-sm font-semibold text-[var(--md-on-primary)] transition-all hover:brightness-105 active:brightness-115 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
      >
        <span>Next</span>
        <ChevronRight className="h-4 w-4 transition-transform duration-150 group-active/next:translate-x-1" aria-hidden="true" />
      </button>
    </nav>
  );
}
