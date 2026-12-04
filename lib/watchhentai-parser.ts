import * as cheerio from 'cheerio';
import type { AnyNode } from 'domhandler';
import type { EpisodeItem, TopicItem, VideoCardItem, VideoDetail } from './types';
import { fixUrl, isSafeExternalUrl, WATCHHENTAI_URL } from './url-safety';

export const WATCHHENTAI_GENRES: TopicItem[] = [
  { name: 'Uncensored', url: `${WATCHHENTAI_URL}/genre/uncensored/`, source: 'watchhentai' },
  { name: '3D', url: `${WATCHHENTAI_URL}/genre/3d/`, source: 'watchhentai' },
  { name: 'Ahegao', url: `${WATCHHENTAI_URL}/genre/ahegao/`, source: 'watchhentai' },
  { name: 'Anal', url: `${WATCHHENTAI_URL}/genre/anal/`, source: 'watchhentai' },
  { name: 'Blackmail', url: `${WATCHHENTAI_URL}/genre/blackmail/`, source: 'watchhentai' },
  { name: 'Blowjob', url: `${WATCHHENTAI_URL}/genre/blowjob/`, source: 'watchhentai' },
  { name: 'Bondage', url: `${WATCHHENTAI_URL}/genre/bondage/`, source: 'watchhentai' },
  { name: 'Creampie', url: `${WATCHHENTAI_URL}/genre/creampie/`, source: 'watchhentai' },
  { name: 'Cosplay', url: `${WATCHHENTAI_URL}/genre/cosplay/`, source: 'watchhentai' },
  { name: 'Dubbed Hentai', url: `${WATCHHENTAI_URL}/genre/dubbed/`, source: 'watchhentai' },
  { name: 'Dark Skin', url: `${WATCHHENTAI_URL}/genre/dark-skin/`, source: 'watchhentai' },
  { name: 'DeepThroat', url: `${WATCHHENTAI_URL}/genre/deepthroat/`, source: 'watchhentai' },
  { name: 'Femdom', url: `${WATCHHENTAI_URL}/genre/femdom/`, source: 'watchhentai' },
  { name: 'Harem', url: `${WATCHHENTAI_URL}/genre/harem/`, source: 'watchhentai' },
  { name: 'Horny Slut', url: `${WATCHHENTAI_URL}/genre/horny-slut/`, source: 'watchhentai' },
  { name: 'Incest', url: `${WATCHHENTAI_URL}/genre/incest/`, source: 'watchhentai' },
  { name: 'Lolicon', url: `${WATCHHENTAI_URL}/genre/lolicon/`, source: 'watchhentai' },
  { name: 'Large Breasts', url: `${WATCHHENTAI_URL}/genre/large-breasts/`, source: 'watchhentai' },
  { name: 'NTR', url: `${WATCHHENTAI_URL}/genre/ntr/`, source: 'watchhentai' },
  { name: 'Public Sex', url: `${WATCHHENTAI_URL}/genre/public-sex/`, source: 'watchhentai' },
  { name: 'Rape', url: `${WATCHHENTAI_URL}/genre/rape/`, source: 'watchhentai' },
  { name: 'School Girls', url: `${WATCHHENTAI_URL}/genre/school-girls/`, source: 'watchhentai' },
  { name: 'Tits Fuck', url: `${WATCHHENTAI_URL}/genre/tits-fuck/`, source: 'watchhentai' },
  { name: 'Virgins', url: `${WATCHHENTAI_URL}/genre/virgins/`, source: 'watchhentai' },
  { name: 'X-Ray', url: `${WATCHHENTAI_URL}/genre/x-ray/`, source: 'watchhentai' },
];

function cleanLazyImage($img: cheerio.Cheerio<AnyNode>): string | null {
  const candidates = [
    $img.attr('data-src'),
    $img.attr('data-lazy-src'),
    $img.attr('src'),
  ];
  for (const raw of candidates) {
    if (!raw || raw.startsWith('data:')) continue;
    const resolved = fixUrl(raw, WATCHHENTAI_URL);
    if (resolved) return resolved;
  }
  return null;
}

function parseBackdropsAttr(raw: string | undefined): string[] | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return undefined;
    const urls = parsed
      .map((u) => fixUrl(typeof u === 'string' ? u : '', WATCHHENTAI_URL))
      .filter((u): u is string => Boolean(u));
    return urls.length > 0 ? urls : undefined;
  } catch {
    return undefined;
  }
}

export function toWatchHentaiCard(
  $: cheerio.CheerioAPI,
  el: AnyNode
): VideoCardItem | null {
  const node = $(el);

  // 1. Featured hero series slide on watchhentai.net homepage
  if (node.hasClass('hero-tv-slide')) {
    const heroAnchor = node.find('h2.hero-tv-title a, a.hero-tv-button, a').first();
    const title =
      node.find('h2.hero-tv-title').first().text().trim() ||
      heroAnchor.attr('title')?.trim() ||
      node.find('img').first().attr('alt')?.trim() ||
      '';
    const href = fixUrl(heroAnchor.attr('href'), WATCHHENTAI_URL);
    if (!title || !href) return null;

    const posterUrl = cleanLazyImage(node.find('.hero-tv-backdrop img, img').first());
    const yearLabel = node.find('.hero-tv-year').first().text().trim() || null;
    const ratingText = node.find('.hero-tv-rating').first().text().trim() || null;
    const genresText = node.find('.hero-tv-genres').first().text().trim() || null;

    return {
      title,
      url: href,
      posterUrl,
      type: 'NSFW',
      source: 'watchhentai',
      sourceName: 'WatchHentai',
      formatBadge: 'Series',
      dateLabel: yearLabel,
      durationLabel: yearLabel,
      viewsLabel: genresText ? genresText.split('•')[0]?.trim() || null : null,
      ratingLabel: ratingText ? `${ratingText} ★` : 'Series',
    };
  }

  // 2. Standard cards: series, episodes, liked/3D cards
  const likedAnchor = node.find('h3.liked-card__title a').first();
  const dataLink = node.find('div.data a').first();
  const h3Anchor = node.find('div.data h3 a').first();
  const epLink = node.find('a.ep-bd-link').first();
  const fallbackAnchor = node.find('a').first();

  const href = fixUrl(
    h3Anchor.attr('href') ||
      likedAnchor.attr('href') ||
      dataLink.attr('href') ||
      epLink.attr('href') ||
      fallbackAnchor.attr('href'),
    WATCHHENTAI_URL
  );
  if (!href) return null;

  const serieName = node.find('div.data span.serie').first().text().trim();
  const epHeading = node.find('div.data h3').first().text().trim();
  const combinedEpisodeTitle =
    serieName && epHeading && !epHeading.toLowerCase().includes(serieName.toLowerCase())
      ? `${serieName} – ${epHeading}`
      : epHeading || serieName;

  const title =
    h3Anchor.text().trim() ||
    likedAnchor.text().trim() ||
    combinedEpisodeTitle ||
    epLink.attr('title')?.trim() ||
    fallbackAnchor.attr('title')?.trim() ||
    node.find('img').first().attr('alt')?.trim() ||
    '';
  if (!title) return null;

  const posterUrl = cleanLazyImage(
    node.find('img.ep-bd-base').first().length > 0
      ? node.find('img.ep-bd-base').first()
      : node.find('img').first()
  );

  const previewThumbs = parseBackdropsAttr(
    node.find('[data-backdrops]').first().attr('data-backdrops') || node.attr('data-backdrops')
  );

  const yearOrDate = node.find('div.buttonyear span').first().text().trim() || null;
  const videoTimeText = node.find('div.videotext div').eq(0).text().trim() || null;
  const videoViewsText = node.find('div.videotext div').eq(1).text().trim() || null;
  const pornDuration = node.find('span.porn-card-duration').first().text().trim() || null;

  const uncBadge = node.find('div.buttonuncensured span').first().text().trim() || null;
  const extraBadge = node.find('div.buttonextra span').first().text().trim() || null;
  const formatBadge = uncBadge || extraBadge || null;

  const durationLabel = pornDuration || yearOrDate || videoTimeText || null;
  const viewsLabel = videoViewsText
    ? `${videoViewsText} views`
    : formatBadge || null;

  const ratingLabel = href.includes('/series/')
    ? 'Series'
    : formatBadge || (href.includes('/3d/') ? '3D' : 'Episode');

  return {
    title,
    url: href,
    posterUrl,
    type: 'NSFW',
    source: 'watchhentai',
    sourceName: 'WatchHentai',
    formatBadge,
    previewThumbs,
    dateLabel: yearOrDate || videoTimeText,
    durationLabel,
    viewsLabel,
    ratingLabel,
  };
}

export function parseWatchHentaiCards(html: string): VideoCardItem[] {
  const $ = cheerio.load(html);
  const items: VideoCardItem[] = [];
  const seen = new Set<string>();

  const pushNode = (el: AnyNode) => {
    const item = toWatchHentaiCard($, el);
    if (item && !seen.has(item.url)) {
      seen.add(item.url);
      items.push(item);
    }
  };

  // Prioritize main archive / grid / home featured & series sections, skip tiny sidebar widgets when archive exists
  const hasMainArchive = $('#archive-content article').length > 0;
  if (hasMainArchive) {
    $('#archive-content article, #dt-tvshows article, #dt-episodes article').each((_, el) => {
      pushNode(el);
    });
    return items;
  }

  // Homepage / category pages: featured series + series + recent episodes + genre blocks
  $('section.home-featured-section article, div.items article').each((_, el) => {
    pushNode(el);
  });

  return items;
}

export function parseWatchHentaiHomeSections(html: string): {
  featuredSeries: VideoCardItem[];
  allItems: VideoCardItem[];
} {
  const $ = cheerio.load(html);
  const featuredSeries: VideoCardItem[] = [];
  const seenSeries = new Set<string>();

  $('#dt-tvshows article').each((_, el) => {
    const item = toWatchHentaiCard($, el);
    if (item && !seenSeries.has(item.url)) {
      seenSeries.add(item.url);
      featuredSeries.push(item);
    }
  });

  const allItems = parseWatchHentaiCards(html);
  return { featuredSeries, allItems };
}

export function parseWatchHentaiTotalPages(html: string, currentPage: number = 1): number {
  const $ = cheerio.load(html);
  let maxPage = currentPage;

  const statusText = $('.pagination__status').first().text().trim();
  const statusMatch = statusText.match(/Page\s+\d+\s+of\s+(\d+)/i);
  if (statusMatch) {
    const n = parseInt(statusMatch[1], 10);
    if (!Number.isNaN(n) && n > maxPage) maxPage = n;
  }

  $('.pagination a, .pagination span').each((_, el) => {
    const href = $(el).attr('href') || '';
    const m = href.match(/\/page\/(\d+)\//);
    if (m) {
      const n = parseInt(m[1], 10);
      if (!Number.isNaN(n) && n > maxPage) maxPage = n;
    }
    const txt = $(el).text().trim();
    if (/^\d+$/.test(txt)) {
      const n = parseInt(txt, 10);
      if (!Number.isNaN(n) && n > maxPage) maxPage = n;
    }
  });

  return maxPage;
}

export function parseWatchHentaiNonce(html: string): string | null {
  const match = html.match(/"nonce"\s*:\s*"([a-zA-Z0-9]+)"/);
  return match?.[1] || null;
}

export function parseWatchHentaiSearchJson(rawJson: unknown): VideoCardItem[] {
  if (!rawJson || typeof rawJson !== 'object' || Array.isArray(rawJson)) return [];
  const obj = rawJson as Record<string, { title?: string; url?: string; img?: string; extra?: { date?: string } }>;
  if ('error' in obj || 'no_posts' in obj) return [];

  const items: VideoCardItem[] = [];
  for (const val of Object.values(obj)) {
    if (!val || typeof val !== 'object') continue;
    const title = String(val.title || '').trim();
    const url = fixUrl(val.url, WATCHHENTAI_URL);
    if (!title || !url) continue;
    const posterUrl = fixUrl(val.img, WATCHHENTAI_URL);
    const dateLabel = val.extra?.date ? String(val.extra.date).trim() : null;
    items.push({
      title,
      url,
      posterUrl,
      type: 'NSFW',
      source: 'watchhentai',
      sourceName: 'WatchHentai',
      dateLabel,
      durationLabel: dateLabel,
      ratingLabel: url.includes('/series/') ? 'Series' : 'Episode',
    });
  }
  return items;
}

export function parseWatchHentaiDetail(html: string, url: string): VideoDetail | null {
  const $ = cheerio.load(html);
  const title = $('h1').first().text().trim();
  if (!title) return null;

  const isSeriesPage = url.includes('/series/');
  const ogPoster = fixUrl($('meta[property="og:image"]').first().attr('content'), WATCHHENTAI_URL);
  const mainCoverPoster = isSeriesPage
    ? cleanLazyImage($('div.sheader div.poster img, div.poster img').first())
    : null;
  const poster = mainCoverPoster || ogPoster || cleanLazyImage($('div.poster img').first());

  const parentSeriesAnchor = isSeriesPage
    ? null
    : $('.pag_episodes .item-all a[href*="/series/"]').first().length > 0
      ? $('.pag_episodes .item-all a[href*="/series/"]').first()
      : $('a[href*="/series/"]')
          .filter((_, el) => {
            const href = $(el).attr('href') || '';
            const txt = $(el).text().trim().toLowerCase();
            return href.length > 32 && (txt === 'all episodes' || !$(el).closest('aside, .sidebar, #sidebar').length);
          })
          .first();

  const seriesUrl = isSeriesPage
    ? url
    : fixUrl(parentSeriesAnchor?.attr('href'), WATCHHENTAI_URL);
  const seriesTitle = isSeriesPage
    ? title
    : parentSeriesAnchor?.attr('title')?.trim() ||
      (() => {
        const rawText = parentSeriesAnchor?.text().trim() || '';
        return rawText && rawText.toLowerCase() !== 'all episodes' ? rawText : null;
      })();

  const description =
    $('meta[property="og:description"]').first().attr('content')?.trim() ||
    $('div.wp-content p').first().text().trim() ||
    null;

  const yearText = $('div.extra span.C a').first().text().trim();
  const yearNum = parseInt(yearText, 10);
  const year = !Number.isNaN(yearNum) ? yearNum : null;

  const tags = [
    ...new Set(
      $('div.sgeneros a')
        .map((_, el) => $(el).text().trim())
        .get()
        .filter(Boolean)
    ),
  ];

  const runtimeText = $('span.runtime').first().text().trim();
  const runtimeMatch = runtimeText.match(/(\d+)/);
  const duration = runtimeMatch ? parseInt(runtimeMatch[1], 10) : null;

  const actors = [
    ...new Set(
      $('span.valor a')
        .map((_, el) => $(el).text().trim())
        .get()
        .filter(Boolean)
    ),
  ];

  const episodes: EpisodeItem[] = [];
  const seenEp = new Set<string>();
  $('ul.episodios li').each((_, li) => {
    const node = $(li);
    const epAnchor =
      node.find('a.tv-ep-card-link').first().length > 0
        ? node.find('a.tv-ep-card-link').first()
        : node.find('a').first();
    const epUrl = fixUrl(epAnchor.attr('href'), WATCHHENTAI_URL);
    if (!epUrl || seenEp.has(epUrl)) return;
    seenEp.add(epUrl);
    const epTitle =
      node.find('span.eptitle').first().text().trim() ||
      epAnchor.attr('title')?.trim() ||
      node.text().trim() ||
      `Episode ${episodes.length + 1}`;
    const numMatch = epTitle.match(/(\d+)/);
    const episodeNumber = numMatch ? parseInt(numMatch[1], 10) : null;
    const thumb = cleanLazyImage(node.find('img').first());
    episodes.push({
      title: epTitle,
      url: epUrl,
      episodeNumber,
      posterUrl: thumb,
    });
  });

  const recommendations: VideoCardItem[] = [];
  const seenRec = new Set<string>();
  $('article.item.tvshows, div.items article').each((_, el) => {
    const item = toWatchHentaiCard($, el);
    if (item && item.url !== url && !seenRec.has(item.url)) {
      seenRec.add(item.url);
      recommendations.push(item);
    }
  });

  const directPlayerMeta = fixUrl(
    $('meta[itemprop="contentUrl"]').first().attr('content'),
    WATCHHENTAI_URL
  );
  const firstEpisodeUrl = episodes[0]?.url || null;
  const playableData = directPlayerMeta ? url : firstEpisodeUrl || url;

  return {
    title,
    url,
    type: 'NSFW',
    source: 'watchhentai',
    sourceName: 'WatchHentai',
    posterUrl: poster,
    seriesTitle: seriesTitle || null,
    seriesUrl: seriesUrl || null,
    seriesPosterUrl: isSeriesPage ? mainCoverPoster || poster : null,
    plot: description,
    year,
    tags,
    score: null,
    duration,
    recommendations: recommendations.slice(0, 12),
    actors,
    episodes: episodes.length > 0 ? episodes : undefined,
    activeEpisodeUrl: directPlayerMeta ? url : firstEpisodeUrl,
    data: playableData,
  };
}

export function parseWatchHentaiMetaUrl(html: string): string | null {
  const $ = cheerio.load(html);
  const raw = $('meta[itemprop="contentUrl"]').first().attr('content');
  const resolved = fixUrl(raw, WATCHHENTAI_URL);
  return resolved && isSafeExternalUrl(resolved) ? resolved : null;
}

export function decodeWatchHentaiCipherUrl(encoded: string): string | null {
  try {
    let s = encoded.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const x = Buffer.from(s, 'base64').toString('latin1');
    const k = 13;
    let r = '';
    for (let i = 0; i < x.length; i++) {
      r += String.fromCharCode(x.charCodeAt(i) ^ ((k + (i % 17)) & 255));
    }
    const reversed = r.split('').reverse().join('');
    const decoded = Buffer.from(reversed, 'base64').toString('utf8').trim();
    return isSafeExternalUrl(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

export function extractWatchHentaiVideoUrls(playerHtml: string): { url: string; type: 'MP4' | 'M3U8'; label: string }[] {
  const text = String(playerHtml);
  const results: { url: string; type: 'MP4' | 'M3U8'; label: string }[] = [];
  const seen = new Set<string>();

  const pushUrl = (rawUrl: string | null, label = 'HD') => {
    if (!rawUrl || seen.has(rawUrl) || !isSafeExternalUrl(rawUrl)) return;
    seen.add(rawUrl);
    const type: 'MP4' | 'M3U8' = rawUrl.includes('.m3u8') ? 'M3U8' : 'MP4';
    results.push({ url: rawUrl, type, label: label.trim() || 'HD' });
  };

  // Primary: whJwSources preserves explicit quality labels (e.g. 1080p, 720p, 480p)
  const jwArrayMatch = text.match(/var\s+whJwSources\s*=\s*(\[[\s\S]*?\]);/);
  if (jwArrayMatch?.[1]) {
    try {
      const arr = JSON.parse(jwArrayMatch[1]) as Array<{ file?: string; label?: string }>;
      for (const entry of arr) {
        if (entry?.file) {
          const decoded = decodeWatchHentaiCipherUrl(entry.file);
          if (decoded) {
            pushUrl(decoded, entry.label || 'HD');
          }
        }
      }
    } catch {
      // Ignore malformed array
    }
  }

  // Fallback: JSON-LD contentUrl (only added if not already discovered with a richer resolution label)
  const ldMatch = text.match(/"contentUrl"\s*:\s*"(https?:\/\/[^"]+\.(?:mp4|m3u8)[^"]*)"/i);
  if (ldMatch?.[1]) {
    pushUrl(ldMatch[1], results.length === 0 ? 'HD' : 'Auto');
  }

  return results;
}
