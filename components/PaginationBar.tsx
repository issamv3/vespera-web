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
      className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-1.5 px-4 pt-2 pb-12 sm:px-6 lg:px-8"
    >
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1 || loading}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--md-outline-variant)] bg-[var(--md-surface-container-low)] px-3.5 text-sm font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-high)] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span>Previous</span>
      </button>

      <div className="flex flex-wrap items-center justify-center gap-1">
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
              className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-lg px-2.5 text-sm font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                entry === page
                  ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)] font-semibold'
                  : 'bg-[var(--md-surface-container-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] border border-[var(--md-outline-variant)]/50'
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
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--md-primary)] px-4 text-sm font-semibold text-[var(--md-on-primary)] hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
      >
        <span>Next</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
