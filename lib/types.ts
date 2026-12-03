export type SourceId = 'brazzpw' | 'watchhentai';

export interface VideoCardItem {
  title: string;
  url: string;
  posterUrl: string | null;
  type: 'NSFW';
  source?: SourceId;
  sourceName?: string;
  formatBadge?: string | null;
  postId?: string | null;
  previewUrl?: string | null;
  previewThumbs?: string[];
  durationLabel?: string | null;
  viewsLabel?: string | null;
  ratingLabel?: string | null;
  dateLabel?: string | null;
}

export interface CategoryDef {
  index: number;
  name: string;
  slug: string;
  url: string;
}

export interface TopicItem {
  name: string;
  url: string;
  source?: SourceId;
}

export interface EpisodeItem {
  title: string;
  url: string;
  episodeNumber: number | null;
  posterUrl?: string | null;
}

export interface CatalogResponse {
  source: SourceId;
  name: string;
  url: string;
  page: number;
  totalPages: number;
  categoryIndex: number;
  items: VideoCardItem[];
  hasNext: boolean;
  isHorizontalImages: boolean;
}

export interface SearchResponse {
  source: SourceId;
  query: string;
  url: string;
  page: number;
  totalPages: number;
  items: VideoCardItem[];
  hasNext: boolean;
}

export interface TopicCatalogResponse {
  source: SourceId;
  name: string;
  topicUrl: string;
  page: number;
  totalPages: number;
  items: VideoCardItem[];
  hasNext: boolean;
}

export interface VideoDetail {
  title: string;
  url: string;
  type: 'NSFW';
  source: SourceId;
  sourceName: string;
  posterUrl: string | null;
  seriesTitle?: string | null;
  seriesUrl?: string | null;
  seriesPosterUrl?: string | null;
  plot: string | null;
  year: number | null;
  tags: string[];
  score: number | null;
  duration: number | null;
  recommendations: VideoCardItem[];
  actors: string[];
  episodes?: EpisodeItem[];
  activeEpisodeUrl?: string | null;
  data: string;
}

export interface StreamLink {
  source: string;
  name: string;
  label?: string;
  url: string;
  type: 'M3U8' | 'MP4';
  referer: string;
}

export interface WatchHistoryEntry {
  item: VideoCardItem;
  currentTime: number;
  duration: number;
  progress: number;
  updatedAt: number;
  episodeUrl?: string | null;
  episodeTitle?: string | null;
}
