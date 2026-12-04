import type { SourceId, TopicItem, VideoCardItem, VideoDetail } from './types';
import { encodeWatchPath } from './url-safety';

export function getSiteBaseUrl(requestUrl?: string): string {
  const envUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (envUrl) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  if (requestUrl) {
    try {
      return new URL(requestUrl).origin;
    } catch {
      // Fallback below
    }
  }
  return 'http://localhost:3000';
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function slugifySegment(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function extractTopicSlug(topic: TopicItem): string {
  try {
    const pathname = new URL(topic.url).pathname.replace(/^\/+|\/+$/g, '');
    if (topic.source === 'watchhentai') {
      const m = pathname.match(/^genre\/([^/]+)/i);
      if (m?.[1]) return m[1].toLowerCase();
    } else {
      const m = pathname.match(/^videos\/tags\/\d+\/([^/]+)/i);
      if (m?.[1]) return m[1].toLowerCase();
    }
  } catch {
    // Fallback to name slug
  }
  return slugifySegment(topic.name);
}

export function buildTopicHref(topic: TopicItem, sourceOverride?: SourceId): string {
  const src = sourceOverride || topic.source || 'brazzpw';
  const slug = extractTopicSlug(topic);
  return src === 'watchhentai' ? `/hentai/${slug}` : `/brazz/${slug}`;
}

export interface SitemapUrlEntry {
  loc: string;
  lastmod?: string;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
  imageUrl?: string | null;
  imageTitle?: string | null;
}

export function buildXmlSitemapIndex(
  sitemaps: { loc: string; lastmod?: string }[]
): string {
  const rows = sitemaps
    .map((item) => {
      const lastmodTag = item.lastmod
        ? `\n    <lastmod>${escapeXml(item.lastmod)}</lastmod>`
        : '';
      return `  <sitemap>\n    <loc>${escapeXml(item.loc)}</loc>${lastmodTag}\n  </sitemap>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</sitemapindex>\n`;
}

export function buildXmlUrlSet(entries: SitemapUrlEntry[]): string {
  const hasImages = entries.some((e) => Boolean(e.imageUrl));
  const imageNs = hasImages
    ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'
    : '';

  const rows = entries
    .map((entry) => {
      const parts = [`    <loc>${escapeXml(entry.loc)}</loc>`];
      if (entry.lastmod) parts.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
      if (entry.changefreq) parts.push(`    <changefreq>${entry.changefreq}</changefreq>`);
      if (typeof entry.priority === 'number') {
        parts.push(`    <priority>${entry.priority.toFixed(2)}</priority>`);
      }
      if (entry.imageUrl) {
        const titleTag = entry.imageTitle
          ? `\n      <image:title>${escapeXml(entry.imageTitle)}</image:title>`
          : '';
        parts.push(
          `    <image:image>\n      <image:loc>${escapeXml(entry.imageUrl)}</image:loc>${titleTag}\n    </image:image>`
        );
      }
      return `  <url>\n${parts.join('\n')}\n  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${imageNs}>\n${rows}\n</urlset>\n`;
}

export function buildWebsiteJsonLd() {
  const baseUrl = getSiteBaseUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Vespera',
    alternateName: 'Vespera Streaming Catalog',
    url: baseUrl,
    isFamilyFriendly: false,
    description:
      'Free HD adult video catalog and uncensored hentai streaming archive featuring adaptive HLS and MP4 playback.',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${baseUrl}/?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildCollectionJsonLd(options: {
  name: string;
  path: string;
  description: string;
  breadcrumbName: string;
  parentName?: string;
  parentPath?: string;
  items: VideoCardItem[];
  topics: TopicItem[];
  source: SourceId;
}) {
  const baseUrl = getSiteBaseUrl();
  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: baseUrl,
    },
  ];
  if (options.parentName && options.parentPath) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: options.parentName,
      item: `${baseUrl}${options.parentPath}`,
    });
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 3,
      name: options.breadcrumbName,
      item: `${baseUrl}${options.path}`,
    });
  } else {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: options.breadcrumbName,
      item: `${baseUrl}${options.path}`,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: options.name,
        url: `${baseUrl}${options.path}`,
        isFamilyFriendly: false,
        description: options.description,
        breadcrumb: {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbItems,
        },
      },
      {
        '@type': 'ItemList',
        name: options.name,
        numberOfItems: options.items.length,
        itemListElement: options.items.slice(0, 24).map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.title,
          url: `${baseUrl}${encodeWatchPath(item.url)}`,
        })),
      },
      {
        '@type': 'ItemList',
        name: options.source === 'watchhentai' ? 'Hentai Genres' : 'Video Categories',
        numberOfItems: options.topics.length,
        itemListElement: options.topics.slice(0, 30).map((topic, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: topic.name,
          url: `${baseUrl}${buildTopicHref(topic, options.source)}`,
        })),
      },
    ],
  };
}

export function buildHentaiCollectionJsonLd(
  items: VideoCardItem[],
  topics: TopicItem[]
) {
  return buildCollectionJsonLd({
    name: 'Watch Hentai Series & Uncensored Episodes HD | Vespera',
    path: '/hentai',
    description:
      'Stream HD hentai series, uncensored anime episodes, and 3D hentai animation with direct episode switching.',
    breadcrumbName: 'Hentai Archive',
    items,
    topics,
    source: 'watchhentai',
  });
}

export function buildVideoObjectJsonLd(detail: VideoDetail) {
  const baseUrl = getSiteBaseUrl();
  const watchPath = encodeWatchPath(detail.url, detail.activeEpisodeUrl);
  const fullUrl = `${baseUrl}${watchPath}`;
  const thumb = detail.posterUrl || detail.seriesPosterUrl;

  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: detail.title,
    description:
      detail.plot ||
      `Watch ${detail.title} in HD on Vespera (${detail.sourceName}).`,
    thumbnailUrl: thumb
      ? `${baseUrl}/api/proxy/image?url=${encodeURIComponent(thumb)}`
      : `${baseUrl}/opengraph-image`,
    url: fullUrl,
    embedUrl: fullUrl,
    uploadDate: detail.year ? `${detail.year}-01-01T00:00:00Z` : undefined,
    duration: detail.duration ? `PT${detail.duration}M` : undefined,
    genre: detail.tags.slice(0, 8),
    actor: detail.actors.map((name) => ({
      '@type': 'Person',
      name,
    })),
    isFamilyFriendly: false,
    contentRating: '18+',
  };
}
