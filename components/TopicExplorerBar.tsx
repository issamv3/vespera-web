'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import type { TopicItem } from '@/lib/types';

interface TopicExplorerBarProps {
  topics: TopicItem[];
  activeTopicUrl: string | null;
  isOpen: boolean;
  onSelectTopic: (topic: TopicItem) => void;
}

export default function TopicExplorerBar({
  topics,
  activeTopicUrl,
  isOpen,
  onSelectTopic,
}: TopicExplorerBarProps) {
  if (!topics || topics.length === 0) return null;

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.section
          aria-label="Browse by topic"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="overflow-hidden"
        >
          <div className="mx-auto max-w-[1440px] px-4 pb-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--md-outline-variant)]/45 pb-3">
              {topics.slice(0, 18).map((topic) => {
                const isSelected = activeTopicUrl === topic.url;
                return (
                  <button
                    key={topic.url}
                    type="button"
                    onClick={() => onSelectTopic(topic)}
                    aria-pressed={isSelected}
                    className={`link-press-gold py-1 text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'text-[var(--md-primary-text)] font-semibold underline underline-offset-4 decoration-2'
                        : 'text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]'
                    }`}
                  >
                    {topic.name}
                  </button>
                );
              })}

              <Link
                href="/topics"
                className="group/all link-press-gold inline-flex items-center gap-1 py-1 text-xs sm:text-sm font-semibold text-[var(--md-primary-text)] hover:underline underline-offset-4 whitespace-nowrap"
              >
                <span>All topics</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover/all:translate-x-0.5 group-hover/all:-translate-y-0.5 group-active/all:translate-x-1 group-active/all:-translate-y-1" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
