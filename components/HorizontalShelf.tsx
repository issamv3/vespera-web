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
          <div className="hidden sm:flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => scrollByStep(-1)}
              aria-label={`Scroll ${title} left`}
              className="group/left inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] active:text-[#febc10] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4 transition-transform duration-150 group-active/left:-translate-x-1" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollByStep(1)}
              aria-label={`Scroll ${title} right`}
              className="group/right inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] active:text-[#febc10] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4 transition-transform duration-150 group-active/right:translate-x-1" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={railRef}
        className="no-scrollbar flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1"
      >
        {children}
      </div>
    </section>
  );
}
