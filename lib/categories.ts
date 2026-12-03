import type { SourceId } from './types';

export interface CategoryItem {
  index: number;
  name: string;
  slug: string;
}

export interface SourceOption {
  id: SourceId;
  name: string;
  tagline: string;
}

export const SOURCE_OPTIONS: SourceOption[] = [
  { id: 'brazzpw', name: 'BrazzPW', tagline: 'Live HLS Catalog' },
  { id: 'watchhentai', name: 'WatchHentai', tagline: 'Anime & Series Archive' },
];

export const MAIN_PAGE: CategoryItem[] = [
  { index: 0, name: 'Newest Videos', slug: 'newest' },
  { index: 1, name: 'Being Watched', slug: 'being-watched' },
  { index: 2, name: 'Top Rated', slug: 'top-rated' },
  { index: 3, name: 'Most Viewed', slug: 'most-viewed' },
];

export const SOURCE_CATEGORIES: Record<SourceId, CategoryItem[]> = {
  brazzpw: MAIN_PAGE,
  watchhentai: [
    { index: 0, name: 'Recent Episodes', slug: 'recent-episodes' },
    { index: 1, name: 'Hentai Series', slug: 'series' },
    { index: 2, name: 'Uncensored', slug: 'uncensored' },
    { index: 3, name: 'Hentai 3D', slug: '3d' },
  ],
};

export function getCategoriesForSource(source: SourceId): CategoryItem[] {
  return SOURCE_CATEGORIES[source] || MAIN_PAGE;
}
