'use client';

import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { getCategoriesForSource } from '@/lib/categories';
import type { SourceId } from '@/lib/types';

interface WorkspaceToolbarProps {
  activeSource: SourceId;
  activeCategory: number;
  viewMode: 'browse' | 'search' | 'topic' | 'watchlist' | 'history';
  searchQuery: string;
  activeTopicName: string;
  itemCount: number;
  onSelectCategory: (index: number) => void;
  onClearFilter: () => void;
}

export default function WorkspaceToolbar({
  activeSource,
  activeCategory,
  viewMode,
  searchQuery,
  activeTopicName,
  itemCount,
  onSelectCategory,
  onClearFilter,
}: WorkspaceToolbarProps) {
  const categories = getCategoriesForSource(activeSource);

  const filterTitle =
    viewMode === 'search'
      ? `Search: "${searchQuery}"`
      : viewMode === 'topic'
        ? activeTopicName
        : null;

  return (
    <section className="mx-auto max-w-[1440px] px-4 pb-4 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between gap-4 border-b border-[var(--md-outline-variant)]/45">
        {filterTitle ? (
          <div className="flex min-w-0 items-center gap-3 pb-2.5">
            <h2 className="truncate font-display text-base sm:text-lg font-bold text-[var(--md-on-surface)]">
              {filterTitle}
            </h2>
            <button
              type="button"
              onClick={onClearFilter}
              className="group/clr inline-flex h-7 items-center gap-1 rounded-md bg-[var(--md-surface-container-high)] px-2.5 text-xs font-medium text-[var(--md-on-surface)] hover:bg-[var(--md-surface-container-highest)] active:text-[#febc10] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="h-3.5 w-3.5 transition-transform duration-150 group-active/clr:rotate-90" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        ) : (
          <div
            role="tablist"
            aria-label="Feed categories"
            className="no-scrollbar flex min-w-0 flex-nowrap items-center gap-5 sm:gap-6 overflow-x-auto"
          >
            {categories.map((cat) => {
              const selected = viewMode === 'browse' && activeCategory === cat.index;
              return (
                <button
                  key={`${activeSource}-${cat.slug}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => onSelectCategory(cat.index)}
                  className={`relative pb-2.5 pt-1 text-xs sm:text-sm font-medium transition-colors active:text-[#febc10] whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'text-[var(--md-on-surface)] font-semibold'
                      : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                  }`}
                >
                  <span>{cat.name}</span>
                  {selected && (
                    <motion.span
                      layoutId="category-tab-underline"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--md-primary)]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        <span className="hidden sm:inline-block pb-2.5 text-xs font-medium text-[var(--md-on-surface-variant)] tabular-nums whitespace-nowrap shrink-0">
          {itemCount} {itemCount === 1 ? 'item' : 'items'}
        </span>
      </div>
    </section>
  );
}
