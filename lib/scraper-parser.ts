import * as cheerio from 'cheerio';
import type { AnyNode } from 'domhandler';
import type { TopicItem, VideoCardItem, VideoDetail } from './types';
import { fixUrl, isSafeExternalUrl, MAIN_URL } from './url-safety';

export function derivePreviewUrlFromPoster(posterUrl: string | null): string | null {
  if (!posterUrl) return null;
  try {
    const parsed = new URL(posterUrl);
    if (
      parsed.hostname.includes('project1content.com') &&
      /\/poster\/poster_\d+\.jpg$/i.test(parsed.pathname)
    ) {
      // Strip optional resize prefix like /m=eaAaGwFb/ and map poster/poster_XX.jpg -> mediabook/mediabook_320p.mp4
      const cleanPath = parsed.pathname
        .replace(/^\/m=[^/]+\//, '/')
        .replace(/\/poster\/poster_\d+\.jpg$/i, '/mediabook/mediabook_320p.mp4');
      return `https://prog-public-ht.project1content.com${cleanPath}`;
    }
  } catch {
    return null;
  }
  return null;
}

export function parsePreviewSnippet(htmlSnippet: string): string | null {
  if (!htmlSnippet || typeof htmlSnippet !== 'string') return null;
  const $ = cheerio.load(htmlSnippet);
  const rawSrc =
    $('video source').first().attr('src') ||
    $('video').first().attr('src') ||
    $('img').first().attr('src');
  const resolved = fixUrl(rawSrc);
  return resolved && isSafeExternalUrl(resolved) ? resolved : null;
}

export function toCardResult(
  $: cheerio.CheerioAPI,
  el: AnyNode
): VideoCardItem | null {
  const node = $(el);
  const link = node.find('a').first();
  if (!link.length) return null;

  const href = fixUrl(link.attr('href'));
  if (!href) return null;

  const headerText = node.find('header.entry-header span').first().text();
  const colonIndex = headerText.indexOf(':');
  const dateLabel =
    colonIndex > 0 ? headerText.substring(0, colonIndex).trim() || null : null;
  const header =
    colonIndex !== -1
      ? headerText.substring(colonIndex + 1).trim()
      : headerText.trim();

  const img = node.find('img').first();
  const title = header || link.attr('title') || img.attr('alt');
  if (!title) return null;

  const posterUrl = fixUrl(img.attr('data-src') || img.attr('src'));
  const postId = node.attr('data-post-id')?.trim() || null;

  const explicitPreview = fixUrl(
    node.attr('data-preview') ||
      node.attr('data-gif') ||
      img.attr('data-preview') ||
      img.attr('data-gif') ||
      node.find('.video-preview video source').first().attr('src') ||
      node.find('.video-preview img').first().attr('src')
  );

  const previewUrl = explicitPreview || derivePreviewUrlFromPoster(posterUrl);

  const rawThumbs = node.find('.video-with-thumbs').first().attr('data-thumbs');
  const previewThumbs = rawThumbs
    ? rawThumbs
        .split(',')
        .map((u) => fixUrl(u))
        .filter((u): u is string => Boolean(u))
    : undefined;

  const durationText = node.find('.duration').first().text().trim() || null;
  const viewsText = node.find('.views').first().text().trim() || null;
  const ratingText = node.find('.rating-bar span').first().text().trim() || null;

  return {
    title: title.trim(),
    url: href,
    posterUrl,
    type: 'NSFW',
    source: 'brazzpw',
    sourceName: 'BrazzPW',
    postId,
    previewUrl,
    previewThumbs: previewThumbs && previewThumbs.length > 0 ? previewThumbs : undefined,
    durationLabel: durationText,
    viewsLabel: viewsText,
    ratingLabel: ratingText,
    dateLabel,
  };
}

export function parseCards(html: string): VideoCardItem[] {
  const $ = cheerio.load(html);
  const results: VideoCardItem[] = [];
  $('article.loop-video').each((_, el) => {
    const item = toCardResult($, el);
    if (item) results.push(item);
  });
  return results;
}

export function parseAjaxVars(html: string): { url: string; nonce: string } | null {
  const match = html.match(/var\s+wpst_ajax_var\s*=\s*(\{[^}]+\})/);
  if (!match || !match[1]) return null;
  try {
    const parsed = JSON.parse(match[1]) as { url?: string; nonce?: string };
    if (!parsed.url || !parsed.nonce) return null;
    const resolvedUrl = new URL(parsed.url, MAIN_URL).toString();
    return { url: resolvedUrl, nonce: parsed.nonce };
  } catch {
    return null;
  }
}

export function parseTotalPages(html: string, currentPage: number = 1): number {
  const $ = cheerio.load(html);
  let maxPage = currentPage;
  $('.pagination a, .pagination span, .nav-links a, .nav-links span').each((_, el) => {
    const href = $(el).attr('href') || '';
    const hrefMatch = href.match(/\/page\/(\d+)\//);
    if (hrefMatch) {
      const n = parseInt(hrefMatch[1], 10);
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

export function parseTopics(html: string): TopicItem[] {
  const $ = cheerio.load(html);
  const seen = new Set<string>();
  const topics: TopicItem[] = [];
  $('a[href*="/videos/tags/"]').each((_, el) => {
    const name = $(el).text().trim();
    const url = fixUrl($(el).attr('href'));
    if (!name || !url || seen.has(url)) return;
    if (name.length > 32 || /^\d+$/.test(name)) return;
    seen.add(url);
    topics.push({ name, url });
  });
  return topics;
}

export function parseVideoDetail(html: string, url: string): VideoDetail | null {
  const $ = cheerio.load(html);
  const title = $('h1.entry-title').first().text().trim();
  if (!title) return null;

  const poster = fixUrl($('meta[itemprop=thumbnailUrl]').attr('content'));
  const description = $('div.video-description p').first().text().trim() || null;

  const uploadDate = $('meta[itemprop=uploadDate]').attr('content');
  const yearMatch = uploadDate ? uploadDate.match(/\d+/) : null;
  const year = yearMatch ? parseInt(yearMatch[0], 10) : null;

  const tags = [
    ...new Set(
      $('div.tags-list a')
        .map((_, el) => $(el).text().trim())
        .get()
        .filter(Boolean)
    ),
  ];

  const scoreRaw = $('div.percentage').first().text().trim().replace(/%$/, '');
  const scoreNum = parseFloat(scoreRaw);
  const score = Number.isNaN(scoreNum) ? null : scoreNum;

  const durationRaw = $('meta[itemprop=duration]').attr('content');
  const durationMatch = durationRaw ? durationRaw.match(/(\d+)M/) : null;
  const duration = durationMatch ? parseInt(durationMatch[1], 10) : null;

  const recommendations: VideoCardItem[] = [];
  $('div.under-video-block article.loop-video').each((_, el) => {
    const item = toCardResult($, el);
    if (item) recommendations.push(item);
  });

  const actors = [
    ...new Set(
      $('div#video-actors a')
        .map((_, el) => $(el).text().trim())
        .get()
        .filter(Boolean)
    ),
  ];

  const iframe = fixUrl($('iframe[name=player]').attr('src'));

  return {
    title,
    url,
    type: 'NSFW',
    source: 'brazzpw',
    sourceName: 'BrazzPW',
    posterUrl: poster,
    plot: description,
    year,
    tags,
    score,
    duration,
    recommendations,
    actors,
    data: iframe || url,
  };
}

export function parsePlayerSrc(html: string): string | null {
  const $ = cheerio.load(html);
  return fixUrl($('iframe[name=player]').attr('src'));
}

export interface ExtractedSource {
  url: string;
  label: string;
}

function normalizeQualityLabel(raw: string | null | undefined, url?: string): string {
  const cleaned = (raw || '').trim();
  if (cleaned && cleaned.toLowerCase() !== 'auto' && cleaned.toLowerCase() !== 'default') {
    return cleaned;
  }
  if (url) {
    const resToken = url.match(/(?:^|[_\-/])(2160p|1440p|1080p|720p|480p|360p|240p)(?:[._\-/?#]|$)/i);
    if (resToken?.[1]) return resToken[1].toLowerCase();
  }
  return cleaned || 'Auto';
}

export function extractM3u8Sources(pageText: string, playerUrl: string): ExtractedSource[] {
  const text = String(pageText);
  const sources: ExtractedSource[] = [];
  const seen = new Set<string>();

  const resolveSrc = (m3u8Path: string): string | null => {
    const clean = m3u8Path.trim();
    if (!clean) return null;
    if (/\.(?:jpe?g|png|webp|gif|svg|css|js)(?:[?#]|$)/i.test(clean)) return null;
    try {
      if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
      if (clean.startsWith('/')) return `${MAIN_URL}${clean}`;
      return new URL(clean, playerUrl).toString();
    } catch {
      return null;
    }
  };

  const objRegex = /\{[^{}]*(?:src|file)\s*:\s*["']([^"']+)["'][^{}]*\}/g;
  let objMatch: RegExpExecArray | null;
  while ((objMatch = objRegex.exec(text)) !== null) {
    const block = objMatch[0];
    const url = resolveSrc(objMatch[1]);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const labelMatch = block.match(/label\s*:\s*["']([^"']+)["']/);
    const resMatch = block.match(/res\s*:\s*["']([^"']+)["']/);
    const label = normalizeQualityLabel(labelMatch?.[1] || resMatch?.[1], url);
    sources.push({ url, label });
  }

  const sourceTagRegex = /<source\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;
  let tagMatch: RegExpExecArray | null;
  while ((tagMatch = sourceTagRegex.exec(text)) !== null) {
    const tag = tagMatch[0];
    const url = resolveSrc(tagMatch[1]);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const labelAttr = tag.match(/\b(?:label|title|size)=["']([^"']+)["']/i);
    sources.push({ url, label: normalizeQualityLabel(labelAttr?.[1], url) });
  }

  if (sources.length === 0) {
    const fallbackMatch = text.match(/(?:src|file)\s*:\s*["']([^"']+\.m3u8[^"']*|[^"']*m3u8[^"']*)["']/i)
      || text.match(/src:\s*["']([^"']+)["']/);
    if (fallbackMatch?.[1]) {
      const url = resolveSrc(fallbackMatch[1]);
      if (url) {
        sources.push({ url, label: normalizeQualityLabel(null, url) });
      }
    }
  }

  return sources;
}

export interface M3u8Variant {
  url: string;
  label: string;
  height: number;
  bandwidth: number;
}

export function parseM3u8MasterVariants(playlistText: string, playlistUrl: string): M3u8Variant[] {
  const lines = String(playlistText).split(/\r?\n/);
  const variants: M3u8Variant[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line.startsWith('#EXT-X-STREAM-INF:')) continue;

    const attrs = line.slice('#EXT-X-STREAM-INF:'.length);
    let uriLine = '';
    for (let j = i + 1; j < lines.length; j++) {
      const candidate = lines[j].trim();
      if (!candidate || candidate.startsWith('#')) continue;
      uriLine = candidate;
      i = j;
      break;
    }
    if (!uriLine) continue;

    let resolved: string;
    try {
      resolved = new URL(uriLine, playlistUrl).toString();
    } catch {
      continue;
    }
    if (!isSafeExternalUrl(resolved) || seen.has(resolved)) continue;
    seen.add(resolved);

    const resMatch = attrs.match(/RESOLUTION=\s*\d+x(\d+)/i);
    const bwMatch = attrs.match(/BANDWIDTH=\s*(\d+)/i);
    const nameMatch = attrs.match(/NAME=\s*"([^"]+)"/i);

    const height = resMatch?.[1] ? parseInt(resMatch[1], 10) : 0;
    const bandwidth = bwMatch?.[1] ? parseInt(bwMatch[1], 10) : 0;
    const label =
      nameMatch?.[1]?.trim() ||
      (height > 0 ? `${height}p` : bandwidth > 0 ? `${Math.round(bandwidth / 1000)}k` : 'Stream');

    variants.push({ url: resolved, label, height, bandwidth });
  }

  variants.sort((a, b) => {
    if (b.height !== a.height) return b.height - a.height;
    return b.bandwidth - a.bandwidth;
  });

  return variants;
}

export function extractM3u8Url(pageText: string, playerUrl: string): string | null {
  const sources = extractM3u8Sources(pageText, playerUrl);
  return sources[0]?.url || null;
}

export function rewriteM3u8Playlist(
  playlistText: string,
  playlistUrl: string,
  referer: string,
  proxyBasePath: string = '/api/proxy/hls'
): string {
  const toProxiedUrl = (rawUri: string): string => {
    const resolved = new URL(rawUri.trim(), playlistUrl).toString();
    const params = new URLSearchParams({ url: resolved, referer });
    return `${proxyBasePath}?${params.toString()}`;
  };

  return playlistText
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/g, (_, uri: string) => {
          return `URI="${toProxiedUrl(uri)}"`;
        });
      }
      return toProxiedUrl(trimmed);
    })
    .join('\n');
}
