import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { VideoCardItem } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function isSeriesCardItem(item: Pick<VideoCardItem, 'url' | 'ratingLabel' | 'formatBadge'>): boolean {
  return (
    item.url.includes('/series/') ||
    item.ratingLabel === 'Series' ||
    item.formatBadge === 'Series'
  );
}
