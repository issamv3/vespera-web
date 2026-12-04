import axios from 'axios';
import type {
  CatalogResponse,
  CategoryDef,
  SearchResponse,
  SourceId,
  StreamLink,
  TopicCatalogResponse,
  TopicItem,
  VideoCardItem,
  VideoDetail,
} from './types';
import {
  extractM3u8Sources,
  parseAjaxVars,
  parseCards,
  parseM3u8MasterVariants,
  parsePlayerSrc,
  parsePreviewSnippet,
  parseTopics,
  parseTotalPages,
  parseVideoDetail,
} from './scraper-parser';
import {
  extractWatchHentaiVideoUrls,
  parseWatchHentaiCards,
  parseWatchHentaiDetail,
  parseWatchHentaiHomeSections,
  parseWatchHentaiMetaUrl,
  parseWatchHentaiNonce,
  parseWatchHentaiSearchJson,
  parseWatchHentaiTotalPages,
  WATCHHENTAI_GENRES,
} from './watchhentai-parser';
import {
  detectSourceFromUrl,
  isAllowedBrazzUrl,
  isAllowedWatchHentaiUrl,
  isSafeExternalUrl,
  MAIN_URL,
  WATCHHENTAI_URL,
} from './url-safety';

export const MAIN_PAGE: CategoryDef[] = [
  { index: 0, name: 'Newest Videos', slug: 'newest', url: `${MAIN_URL}/videos/` },
  { index: 1, name: 'Being Watched', slug: 'being-watched', url: `${MAIN_URL}/videos/sortby/beingwatched/` },
  { index: 2, name: 'Top Rated', slug: 'top-rated', url: `${MAIN_URL}/videos/sortby/rating/` },
  { index: 3, name: 'Most Viewed', slug: 'most-viewed', url: `${MAIN_URL}/videos/sortby/views/` },
];

export const WATCHHENTAI_MAIN_PAGE: CategoryDef[] = [
  { index: 0, name: 'Recent Episodes', slug: 'recent-episodes', url: `${WATCHHENTAI_URL}/videos/` },
  { index: 1, name: 'Hentai Series', slug: 'series', url: `${WATCHHENTAI_URL}/series/` },
  { index: 2, name: 'Uncensored', slug: 'uncensored', url: `${WATCHHENTAI_URL}/genre/uncensored/` },
  { index: 3, name: 'Hentai 3D', slug: '3d', url: `${WATCHHENTAI_URL}/genre/3d/` },
];

const http = axios.create({
  timeout: 25000,
  headers: {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Accept-Language': 'en-US,en;q=0.9',
  },
});

export async function getHtml(url: string, referer?: string): Promise<string> {
  if (!isSafeExternalUrl(url)) {
    throw new Error('Blocked unsafe URL');
  }
  const res = await http.get<string>(url, {
    headers: referer ? { Referer: referer } : undefined,
    responseType: 'text',
  });
  return String(res.data);
}

function dedupeCards(list: VideoCardItem[]): VideoCardItem[] {
  const seen = new Set<string>();
  const out: VideoCardItem[] = [];
  for (const item of list) {
    if (!seen.has(item.url)) {
      seen.add(item.url);
      out.push(item);
    }
  }
  return out;
}

/* ─────────────────────── BrazzPW Scraper ─────────────────────── */

async function getBrazzMainPage(
  page: number = 1,
  categoryIndex: number = 0,
  doubleDensity: boolean = true
): Promise<CatalogResponse> {
  const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  const safeCat =
    Number.isFinite(categoryIndex) && categoryIndex >= 0 && categoryIndex < MAIN_PAGE.length
      ? Math.floor(categoryIndex)
      : 0;

  const request = MAIN_PAGE[safeCat];

  if (!doubleDensity) {
    const pageUrl = safePage <= 1 ? request.url : `${request.url}page/${safePage}/`;
    const html = await getHtml(pageUrl);
    const items = parseCards(html);
    const totalPages = parseTotalPages(html, safePage);
    return {
      source: 'brazzpw',
      name: request.name,
      url: pageUrl,
      page: safePage,
      totalPages,
      categoryIndex: safeCat,
      items,
      hasNext: safePage < totalPages || items.length > 0,
      isHorizontalImages: true,
    };
  }

  const upstreamPageA = (safePage - 1) * 2 + 1;
  const upstreamPageB = upstreamPageA + 1;
  const urlA = upstreamPageA <= 1 ? request.url : `${request.url}page/${upstreamPageA}/`;
  const urlB = `${request.url}page/${upstreamPageB}/`;

  const [htmlA, htmlB] = await Promise.all([
    getHtml(urlA),
    getHtml(urlB).catch(() => ''),
  ]);

  const itemsA = parseCards(htmlA);
  const itemsB = htmlB ? parseCards(htmlB) : [];
  const items = dedupeCards([...itemsA, ...itemsB]);
  const rawTotal = Math.max(
    parseTotalPages(htmlA, upstreamPageA),
    htmlB ? parseTotalPages(htmlB, upstreamPageB) : upstreamPageA
  );
  const totalPages = Math.max(1, Math.ceil(rawTotal / 2));

  return {
    source: 'brazzpw',
    name: request.name,
    url: urlA,
    page: safePage,
    totalPages,
    categoryIndex: safeCat,
    items,
    hasNext: safePage < totalPages && items.length > 0,
    isHorizontalImages: true,
  };
}

/* ───────────────────── WatchHentai Scraper ───────────────────── */

let cachedWhNonce: { value: string; fetchedAt: number } | null = null;

async function resolveWatchHentaiNonce(forceRefresh = false): Promise<string | null> {
  const now = Date.now();
  if (!forceRefresh && cachedWhNonce && now - cachedWhNonce.fetchedAt < 10 * 60 * 1000) {
    return cachedWhNonce.value;
  }
  const html = await getHtml(WATCHHENTAI_URL);
  const nonce = parseWatchHentaiNonce(html);
  if (nonce) {
    cachedWhNonce = { value: nonce, fetchedAt: now };
  }
  return nonce;
}

async function getWatchHentaiMainPage(
  page: number = 1,
  categoryIndex: number = 0,
  doubleDensity: boolean = true
): Promise<CatalogResponse> {
  const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  const safeCat =
    Number.isFinite(categoryIndex) && categoryIndex >= 0 && categoryIndex < WATCHHENTAI_MAIN_PAGE.length
      ? Math.floor(categoryIndex)
      : 0;

  const request = WATCHHENTAI_MAIN_PAGE[safeCat];

  // Shelf mode (doubleDensity === false): for category 1 (Series), keep ONLY /series/ items, putting /series/ vertical posters first
  if (!doubleDensity) {
    const pageUrl = safePage <= 1 ? request.url : `${request.url}page/${safePage}/`;
    if (safeCat === 1 && safePage === 1) {
      const [homeHtml, seriesHtml] = await Promise.all([
        getHtml(`${WATCHHENTAI_URL}/`, `${WATCHHENTAI_URL}/`).catch(() => ''),
        getHtml(pageUrl, `${WATCHHENTAI_URL}/`),
      ]);
      const homeSections = homeHtml ? parseWatchHentaiHomeSections(homeHtml) : { featuredSeries: [], allItems: [] };
      const seriesItems = parseWatchHentaiCards(seriesHtml);
      const items = dedupeCards([...seriesItems, ...homeSections.featuredSeries]).filter((item) =>
        item.url.includes('/series/')
      );
      const totalPages = parseWatchHentaiTotalPages(seriesHtml, safePage);
      return {
        source: 'watchhentai',
        name: request.name,
        url: pageUrl,
        page: safePage,
        totalPages,
        categoryIndex: safeCat,
        items,
        hasNext: safePage < totalPages && items.length > 0,
        isHorizontalImages: false,
      };
    }

    const html = await getHtml(pageUrl, `${WATCHHENTAI_URL}/`);
    const parsed = parseWatchHentaiCards(html);
    const items =
      safeCat === 0
        ? parsed.filter((item) => !item.url.includes('/series/'))
        : safeCat === 1
          ? parsed.filter((item) => item.url.includes('/series/'))
          : parsed;
    const totalPages = parseWatchHentaiTotalPages(html, safePage);
    return {
      source: 'watchhentai',
      name: request.name,
      url: pageUrl,
      page: safePage,
      totalPages,
      categoryIndex: safeCat,
      items,
      hasNext: safePage < totalPages && items.length > 0,
      isHorizontalImages: safeCat === 0,
    };
  }

  // Home Videos View (Category 0, Page 1): keep strictly episode/video cards isolated from /series/
  if (safeCat === 0 && safePage === 1) {
    const [homeHtml, videosHtmlA, videosHtmlB] = await Promise.all([
      getHtml(`${WATCHHENTAI_URL}/`, `${WATCHHENTAI_URL}/`).catch(() => ''),
      getHtml(request.url, `${WATCHHENTAI_URL}/`),
      getHtml(`${request.url}page/2/`, `${WATCHHENTAI_URL}/`).catch(() => ''),
    ]);

    const homeVideos = (homeHtml ? parseWatchHentaiCards(homeHtml) : []).filter(
      (item) => !item.url.includes('/series/')
    );
    const videoItemsA = parseWatchHentaiCards(videosHtmlA).filter(
      (item) => !item.url.includes('/series/')
    );
    const videoItemsB = (videosHtmlB ? parseWatchHentaiCards(videosHtmlB) : []).filter(
      (item) => !item.url.includes('/series/')
    );
    const items = dedupeCards([...videoItemsA, ...videoItemsB, ...homeVideos]);
    const rawTotal = Math.max(
      parseWatchHentaiTotalPages(videosHtmlA, 1),
      videosHtmlB ? parseWatchHentaiTotalPages(videosHtmlB, 2) : 1
    );
    const totalPages = Math.max(1, Math.ceil(rawTotal / 2));

    return {
      source: 'watchhentai',
      name: request.name,
      url: request.url,
      page: safePage,
      totalPages,
      categoryIndex: safeCat,
      items,
      hasNext: safePage < totalPages && items.length > 0,
      isHorizontalImages: true,
    };
  }

  // Double-density pagination across WatchHentai categories (Series, Recent Episodes, Uncensored, 3D)
  const upstreamPageA = (safePage - 1) * 2 + 1;
  const upstreamPageB = upstreamPageA + 1;
  const urlA = upstreamPageA <= 1 ? request.url : `${request.url}page/${upstreamPageA}/`;
  const urlB = `${request.url}page/${upstreamPageB}/`;

  const [htmlA, htmlB] = await Promise.all([
    getHtml(urlA, `${WATCHHENTAI_URL}/`),
    getHtml(urlB, `${WATCHHENTAI_URL}/`).catch(() => ''),
  ]);

  const itemsA = parseWatchHentaiCards(htmlA);
  const itemsB = htmlB ? parseWatchHentaiCards(htmlB) : [];
  const merged = dedupeCards([...itemsA, ...itemsB]);
  const items =
    safeCat === 0
      ? merged.filter((item) => !item.url.includes('/series/'))
      : safeCat === 1
        ? merged.filter((item) => item.url.includes('/series/'))
        : merged;
  const rawTotal = Math.max(
    parseWatchHentaiTotalPages(htmlA, upstreamPageA),
    htmlB ? parseWatchHentaiTotalPages(htmlB, upstreamPageB) : upstreamPageA
  );
  const totalPages = Math.max(1, Math.ceil(rawTotal / 2));

  return {
    source: 'watchhentai',
    name: request.name,
    url: urlA,
    page: safePage,
    totalPages,
    categoryIndex: safeCat,
    items,
    hasNext: safePage < totalPages && items.length > 0,
    isHorizontalImages: safeCat === 0,
  };
}

async function getWatchHentaiTopicVideos(
  topicUrl: string,
  topicName: string,
  page: number = 1
): Promise<TopicCatalogResponse> {
  if (!isAllowedWatchHentaiUrl(topicUrl)) {
    throw new Error('Invalid WatchHentai topic URL');
  }
  const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  const normalizedBase = topicUrl.endsWith('/') ? topicUrl : `${topicUrl}/`;
  const pageUrl = safePage <= 1 ? normalizedBase : `${normalizedBase}page/${safePage}/`;
  const html = await getHtml(pageUrl, `${WATCHHENTAI_URL}/`);
  const items = parseWatchHentaiCards(html);
  const totalPages = parseWatchHentaiTotalPages(html, safePage);

  return {
    source: 'watchhentai',
    name: topicName,
    topicUrl: normalizedBase,
    page: safePage,
    totalPages,
    items,
    hasNext: safePage < totalPages && items.length > 0,
  };
}

async function searchWatchHentaiJson(query: string): Promise<VideoCardItem[]> {
  let nonce = await resolveWatchHentaiNonce(false);
  if (!nonce) return [];

  const fetchDooPlay = async (n: string) => {
    const res = await http.get<unknown>(
      `${WATCHHENTAI_URL}/wp-json/dooplay/search/?keyword=${encodeURIComponent(query)}&nonce=${encodeURIComponent(n)}`,
      {
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          Referer: `${WATCHHENTAI_URL}/`,
        },
      }
    );
    return res.data;
  };

  let payload = await fetchDooPlay(nonce).catch(() => null);
  if (
    payload &&
    typeof payload === 'object' &&
    'error' in (payload as Record<string, unknown>) &&
    !('no_posts' in (payload as Record<string, unknown>))
  ) {
    nonce = await resolveWatchHentaiNonce(true);
    if (!nonce) return [];
    payload = await fetchDooPlay(nonce).catch(() => null);
  }

  return parseWatchHentaiSearchJson(payload);
}

async function searchWatchHentai(query: string, page: number = 1): Promise<SearchResponse> {
  const cleanQuery = query.trim();
  const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  const htmlUrl =
    safePage <= 1
      ? `${WATCHHENTAI_URL}/?s=${encodeURIComponent(cleanQuery)}`
      : `${WATCHHENTAI_URL}/page/${safePage}/?s=${encodeURIComponent(cleanQuery)}`;

  const [html, jsonItems] = await Promise.all([
    getHtml(htmlUrl, `${WATCHHENTAI_URL}/`).catch(() => ''),
    safePage === 1 ? searchWatchHentaiJson(cleanQuery).catch(() => []) : Promise.resolve([]),
  ]);

  const htmlItems = html ? parseWatchHentaiCards(html) : [];
  const merged = dedupeCards([...htmlItems, ...jsonItems]);
  const totalPages = html ? parseWatchHentaiTotalPages(html, safePage) : 1;

  return {
    source: 'watchhentai',
    query: cleanQuery,
    url: htmlUrl,
    page: safePage,
    totalPages,
    items: merged,
    hasNext: safePage < totalPages && htmlItems.length > 0,
  };
}

/* ─────────────────────── Unified Multi-Source API ─────────────────────── */

export async function getMainPage(
  page: number = 1,
  categoryIndex: number = 0,
  doubleDensity: boolean = true,
  source: SourceId = 'brazzpw'
): Promise<CatalogResponse> {
  if (source === 'watchhentai') {
    return getWatchHentaiMainPage(page, categoryIndex, doubleDensity);
  }
  return getBrazzMainPage(page, categoryIndex, doubleDensity);
}

export async function getTopics(source: SourceId = 'brazzpw'): Promise<TopicItem[]> {
  if (source === 'watchhentai') {
    return WATCHHENTAI_GENRES;
  }
  const html = await getHtml(`${MAIN_URL}/categories/`);
  return parseTopics(html).map((t) => ({ ...t, source: 'brazzpw' as const }));
}

export async function getTopicVideos(
  topicUrl: string,
  topicName: string,
  page: number = 1
): Promise<TopicCatalogResponse> {
  const source = detectSourceFromUrl(topicUrl);
  if (source === 'watchhentai') {
    return getWatchHentaiTopicVideos(topicUrl, topicName, page);
  }
  if (!isAllowedBrazzUrl(topicUrl)) {
    throw new Error('Invalid topic URL');
  }

  const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  const normalizedBase = topicUrl.endsWith('/') ? topicUrl : `${topicUrl}/`;

  const buildTopicPageUrl = (targetPage: number): string => {
    if (targetPage <= 1) return normalizedBase;
    const stripped = normalizedBase.replace(/\/free-brazz-premium[^/]*\/?$/, '/');
    return `${stripped}page/${targetPage}/`;
  };

  const upstreamPageA = (safePage - 1) * 2 + 1;
  const upstreamPageB = upstreamPageA + 1;
  const urlA = buildTopicPageUrl(upstreamPageA);
  const urlB = buildTopicPageUrl(upstreamPageB);

  const [htmlA, htmlB] = await Promise.all([
    getHtml(urlA),
    getHtml(urlB).catch(() => ''),
  ]);

  const items = dedupeCards([...parseCards(htmlA), ...(htmlB ? parseCards(htmlB) : [])]);
  const rawTotal = Math.max(
    parseTotalPages(htmlA, upstreamPageA),
    htmlB ? parseTotalPages(htmlB, upstreamPageB) : upstreamPageA
  );
  const totalPages = Math.max(1, Math.ceil(rawTotal / 2));

  return {
    source: 'brazzpw',
    name: topicName,
    topicUrl: normalizedBase,
    page: safePage,
    totalPages,
    items,
    hasNext: safePage < totalPages && items.length > 0,
  };
}

export async function searchVideos(
  query: string,
  page: number = 1,
  source: SourceId = 'brazzpw'
): Promise<SearchResponse> {
  if (source === 'watchhentai') {
    return searchWatchHentai(query, page);
  }

  const cleanQuery = query.trim();
  const safePage = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  const encoded = encodeURIComponent(cleanQuery);
  const url =
    safePage <= 1
      ? `${MAIN_URL}/search/?s=${encoded}`
      : `${MAIN_URL}/search/page/${safePage}/?s=${encoded}`;

  const html = await getHtml(url);
  const items = parseCards(html);
  const totalPages = parseTotalPages(html, safePage);

  return {
    source: 'brazzpw',
    query: cleanQuery,
    url,
    page: safePage,
    totalPages,
    items,
    hasNext: safePage < totalPages || items.length > 0,
  };
}

export async function quickSearch(
  query: string,
  source: SourceId = 'brazzpw'
): Promise<VideoCardItem[]> {
  if (source === 'watchhentai') {
    const jsonRes = await searchWatchHentaiJson(query.trim()).catch(() => []);
    if (jsonRes.length > 0) return jsonRes;
    const htmlRes = await searchWatchHentai(query, 1);
    return htmlRes.items;
  }
  const res = await searchVideos(query, 1, 'brazzpw');
  return res.items;
}

export async function loadVideo(url: string): Promise<VideoDetail | null> {
  const source = detectSourceFromUrl(url);
  if (!source) {
    throw new Error('Invalid video source URL');
  }
  if (source === 'watchhentai') {
    const html = await getHtml(url, `${WATCHHENTAI_URL}/`);
    const detail = parseWatchHentaiDetail(html, url);
    if (!detail) return null;

    if (
      detail.seriesUrl &&
      detail.seriesUrl !== url &&
      isAllowedWatchHentaiUrl(detail.seriesUrl)
    ) {
      try {
        const seriesHtml = await getHtml(detail.seriesUrl, url);
        const seriesDetail = parseWatchHentaiDetail(seriesHtml, detail.seriesUrl);
        if (seriesDetail) {
          const mergedEpisodes =
            seriesDetail.episodes && seriesDetail.episodes.length >= (detail.episodes?.length || 0)
              ? seriesDetail.episodes
              : detail.episodes;
          return {
            ...detail,
            seriesTitle: seriesDetail.title || detail.seriesTitle,
            seriesUrl: seriesDetail.url,
            seriesPosterUrl: seriesDetail.seriesPosterUrl || seriesDetail.posterUrl || detail.posterUrl,
            plot: detail.plot || seriesDetail.plot,
            year: detail.year ?? seriesDetail.year,
            duration: detail.duration ?? seriesDetail.duration,
            tags: detail.tags.length > 0 ? detail.tags : seriesDetail.tags,
            actors: detail.actors.length > 0 ? detail.actors : seriesDetail.actors,
            recommendations:
              detail.recommendations.length > 0 ? detail.recommendations : seriesDetail.recommendations,
            episodes: mergedEpisodes,
          };
        }
      } catch {
        // Return episode detail without failing if parent series fetch errors
      }
    }
    return detail;
  }
  const html = await getHtml(url);
  return parseVideoDetail(html, url);
}

async function expandMasterM3u8Links(links: StreamLink[]): Promise<StreamLink[]> {
  if (links.length !== 1 || links[0].type !== 'M3U8') {
    return links;
  }
  const primary = links[0];
  try {
    const res = await http.get<string>(primary.url, {
      timeout: 5500,
      responseType: 'text',
      headers: {
        Referer: primary.referer,
        Origin: new URL(primary.referer).origin,
      },
    });
    const text = String(res.data || '');
    if (!text.includes('#EXT-X-STREAM-INF:')) {
      return links;
    }
    const variants = parseM3u8MasterVariants(text, primary.url);
    if (variants.length < 2) {
      return links;
    }
    return [
      {
        ...primary,
        name: `${primary.source} (Auto)`,
        label: 'Auto',
      },
      ...variants.map((v) => ({
        source: primary.source,
        name: `${primary.source} (${v.label})`,
        label: v.label,
        url: v.url,
        type: 'M3U8' as const,
        referer: primary.referer,
      })),
    ];
  } catch {
    return links;
  }
}

export async function loadLinks(data: string): Promise<StreamLink[]> {
  const source = detectSourceFromUrl(data);
  if (!source) {
    throw new Error('Invalid player data URL');
  }

  if (source === 'watchhentai') {
    if (!isAllowedWatchHentaiUrl(data)) {
      throw new Error('Invalid WatchHentai URL');
    }
    const pageHtml = await getHtml(data, `${WATCHHENTAI_URL}/`);
    let metaUrl = parseWatchHentaiMetaUrl(pageHtml);

    if (!metaUrl) {
      // If user opened a /series/ URL directly, auto-resolve the first episode URL
      const parsedDetail = parseWatchHentaiDetail(pageHtml, data);
      const firstEp = parsedDetail?.episodes?.[0]?.url;
      if (firstEp && isAllowedWatchHentaiUrl(firstEp)) {
        const epHtml = await getHtml(firstEp, data);
        metaUrl = parseWatchHentaiMetaUrl(epHtml);
      }
    }

    if (!metaUrl || !isSafeExternalUrl(metaUrl)) return [];
    const playerHtml = await getHtml(metaUrl, `${WATCHHENTAI_URL}/`);
    const extracted = extractWatchHentaiVideoUrls(playerHtml);

    const whLinks: StreamLink[] = extracted.map((item) => ({
      source: 'WatchHentai',
      name: item.label ? `WatchHentai (${item.label})` : 'WatchHentai',
      label: item.label,
      url: item.url,
      type: item.type,
      referer: `${WATCHHENTAI_URL}/`,
    }));

    return expandMasterM3u8Links(whLinks);
  }

  if (!isAllowedBrazzUrl(data)) {
    throw new Error('Invalid BrazzPW player URL');
  }

  let playerUrl: string | null = null;
  if (data.includes('/player/')) {
    playerUrl = data;
  } else {
    const html = await getHtml(data);
    playerUrl = parsePlayerSrc(html);
    if (!playerUrl || !isAllowedBrazzUrl(playerUrl)) return [];
  }

  const pageText = await getHtml(playerUrl, `${MAIN_URL}/`);
  const sources = extractM3u8Sources(pageText, playerUrl);

  const brazzLinks: StreamLink[] = sources
    .filter((src) => isSafeExternalUrl(src.url))
    .map((src) => ({
      source: 'BrazzPW',
      name: src.label && src.label !== 'auto' ? `BrazzPW (${src.label})` : 'BrazzPW',
      label: src.label,
      url: src.url,
      type: 'M3U8' as const,
      referer: playerUrl!,
    }));

  return expandMasterM3u8Links(brazzLinks);
}

let cachedAjaxCfg: { url: string; nonce: string; fetchedAt: number } | null = null;

async function resolveAjaxConfig(): Promise<{ url: string; nonce: string } | null> {
  const now = Date.now();
  if (cachedAjaxCfg && now - cachedAjaxCfg.fetchedAt < 10 * 60 * 1000) {
    return { url: cachedAjaxCfg.url, nonce: cachedAjaxCfg.nonce };
  }
  const html = await getHtml(`${MAIN_URL}/videos/`);
  const cfg = parseAjaxVars(html);
  if (cfg && isAllowedBrazzUrl(cfg.url)) {
    cachedAjaxCfg = { ...cfg, fetchedAt: now };
    return cfg;
  }
  return null;
}

export async function getVideoPreviewUrl(postId: string): Promise<string | null> {
  const cleanId = postId.trim();
  if (!/^\d+$/.test(cleanId)) return null;

  const cfg = await resolveAjaxConfig();
  if (!cfg) return null;

  const params = new URLSearchParams({
    action: 'wpst_load_video_preview',
    nonce: cfg.nonce,
    post_id: cleanId,
  });

  const res = await http.post<{ success?: boolean; data?: string }>(
    cfg.url,
    params.toString(),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Referer: `${MAIN_URL}/videos/`,
        'X-Requested-With': 'XMLHttpRequest',
      },
    }
  );

  if (!res.data?.success || typeof res.data.data !== 'string') {
    return null;
  }

  return parsePreviewSnippet(res.data.data);
}

export async function getWatchHentaiPreviewFrames(seriesOrEpUrl: string): Promise<string[]> {
  if (!isAllowedWatchHentaiUrl(seriesOrEpUrl)) return [];
  const html = await getHtml(seriesOrEpUrl, `${WATCHHENTAI_URL}/`);
  const detail = parseWatchHentaiDetail(html, seriesOrEpUrl);
  if (!detail) return [];
  const thumbs = (detail.episodes || [])
    .map((ep) => ep.posterUrl)
    .filter((u): u is string => Boolean(u));
  if (thumbs.length > 0) return thumbs.slice(0, 8);
  return detail.posterUrl ? [detail.posterUrl] : [];
}
