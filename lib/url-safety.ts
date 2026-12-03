import type { SourceId } from './types';

export const MAIN_URL = 'https://brazzpw.xyz';
export const WATCHHENTAI_URL = 'https://watchhentai.net';

const ALLOWED_BRAZZ_HOSTS = new Set(['brazzpw.xyz', 'www.brazzpw.xyz']);
const ALLOWED_WATCHHENTAI_HOSTS = new Set(['watchhentai.net', 'www.watchhentai.net']);

const PRIVATE_IPV4_RANGES = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
];

function isPrivateOrLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '::1' ||
    host === '::' ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd')
  ) {
    return true;
  }
  return PRIVATE_IPV4_RANGES.some((rx) => rx.test(host));
}

export function isSafeExternalUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (isPrivateOrLocalHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function isAllowedBrazzUrl(raw: string | null | undefined): boolean {
  if (!isSafeExternalUrl(raw)) return false;
  try {
    const parsed = new URL(String(raw).trim());
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_BRAZZ_HOSTS.has(host) || host.endsWith('.brazzpw.xyz');
  } catch {
    return false;
  }
}

export function isAllowedWatchHentaiUrl(raw: string | null | undefined): boolean {
  if (!isSafeExternalUrl(raw)) return false;
  try {
    const parsed = new URL(String(raw).trim());
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_WATCHHENTAI_HOSTS.has(host) || host.endsWith('.watchhentai.net');
  } catch {
    return false;
  }
}

export function detectSourceFromUrl(raw: string | null | undefined): SourceId | null {
  if (isAllowedWatchHentaiUrl(raw)) return 'watchhentai';
  if (isAllowedBrazzUrl(raw)) return 'brazzpw';
  return null;
}

export function isAllowedSourceUrl(raw: string | null | undefined): boolean {
  return detectSourceFromUrl(raw) !== null;
}

export function normalizeVideoKey(raw: string): string {
  try {
    const parsed = new URL(raw.trim());
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
  } catch {
    return raw.trim().replace(/\/+$/, '');
  }
}

export function inferRefererForUrl(raw: string | null | undefined): string {
  if (!raw) return `${MAIN_URL}/`;
  if (isAllowedWatchHentaiUrl(raw) || raw.includes('hstorage.xyz')) {
    return `${WATCHHENTAI_URL}/`;
  }
  return `${MAIN_URL}/`;
}

export function fixUrl(url: string | null | undefined, baseUrl: string = MAIN_URL): string | null {
  if (!url) return null;
  const trimmed = String(url).trim();
  if (!trimmed) return null;
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return null;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return isSafeExternalUrl(trimmed) ? trimmed : null;
  }
  if (trimmed.startsWith('//')) {
    const candidate = `https:${trimmed}`;
    return isSafeExternalUrl(candidate) ? candidate : null;
  }
  if (trimmed.startsWith('/')) {
    return `${baseUrl}${trimmed}`;
  }
  return `${baseUrl}/${trimmed}`;
}
