'use client';

import Link from 'next/link';
import { Compass } from 'lucide-react';
import type { TopicItem } from '@/lib/types';

interface TopicExplorerBarProps {
  topics: TopicItem[];
  activeTopicUrl: string | null;
  onSelectTopic: (topic: TopicItem) => void;
}

export default function TopicExplorerBar({
  topics,
  activeTopicUrl,
  onSelectTopic,
}: TopicExplorerBarProps) {
  if (!topics || topics.length === 0) return null;

  return (
    <section
      aria-label="Browse by topic"
      className="mx-auto max-w-[1440px] px-4 pb-4 sm:px-6 lg:px-8"
    >
      <div className="flex items-center gap-3">
        <div className="hidden sm:inline-flex h-9 items-center gap-1.5 text-xs font-semibold text-[var(--md-on-surface-variant)] whitespace-nowrap shrink-0">
          <Compass className="h-4 w-4 text-[var(--md-primary-text)]" aria-hidden="true" />
          <span>Topics</span>
        </div>

        <div className="no-scrollbar flex flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto pr-6 [mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)]">
          {topics.slice(0, 20).map((topic) => {
            const isSelected = activeTopicUrl === topic.url;
            return (
              <button
                key={topic.url}
                type="button"
                onClick={() => onSelectTopic(topic)}
                aria-pressed={isSelected}
                className={`h-9 rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--md-primary)] text-[var(--md-on-primary)] font-semibold'
                    : 'bg-[var(--md-surface-container-low)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-surface-container-high)] hover:text-[var(--md-on-surface)] border border-[var(--md-outline-variant)]/55'
                }`}
              >
                {topic.name}
              </button>
            );
          })}
        </div>

        <Link
          href="/topics"
          className="inline-flex h-9 items-center text-xs font-semibold text-[var(--md-primary-text)] hover:underline whitespace-nowrap shrink-0"
        >
          All topics
        </Link>
      </div>
    </section>
  );
}
