'use client';

import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalShelfProps {
  ariaLabel: string;
  icon?: React.ReactNode;
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export default function HorizontalShelf({
  ariaLabel,
  icon,
  title,
  actions,
  children,
  maxWidthClass = 'max-w-[1440px]',
}: HorizontalShelfProps) {
  const railRef = useRef<HTMLDivElement>(null);

  const scrollByStep = (direction: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    const distance = Math.max(280, Math.round(rail.clientWidth * 0.72));
    rail.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  return (
    <section
      aria-label={ariaLabel}
      className={`mx-auto w-full ${maxWidthClass} px-4 pb-6 sm:px-6 lg:px-8`}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {icon}
          <h2 className="truncate font-display text-base sm:text-lg font-bold text-[var(--md-on-surface)]">
            {title}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {actions}
          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollByStep(-1)}
              aria-label={`Scroll ${title} left`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--md-outline-variant)]/55 bg-[var(--md-surface-container-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollByStep(1)}
              aria-label={`Scroll ${title} right`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--md-outline-variant)]/55 bg-[var(--md-surface-container-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={railRef}
        className="no-scrollbar flex gap-3.5 sm:gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1"
      >
        {children}
      </div>
    </section>
  );
}
