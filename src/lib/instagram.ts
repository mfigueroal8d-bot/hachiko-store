/**
 * Parses and validates official Instagram Post / Reel URLs.
 * Supports:
 * - https://www.instagram.com/p/<CODE>/
 * - https://www.instagram.com/reel/<CODE>/
 * - https://www.instagram.com/tv/<CODE>/
 * - https://www.instagram.com/<username>/p/<CODE>/
 * - https://www.instagram.com/<username>/reel/<CODE>/
 */
export interface ParsedInstagramPost {
  type: 'p' | 'reel' | 'tv';
  code: string;
  canonicalUrl: string;
  embedUrl: string;
}

export function parseInstagramPostUrl(input: unknown): ParsedInstagramPost | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  if (host !== 'instagram.com' && host !== 'www.instagram.com' && host !== 'm.instagram.com') {
    return null;
  }

  // Match /p/CODE, /reel/CODE, /tv/CODE, or /username/p/CODE, /username/reel/CODE
  const match = url.pathname.match(
    /^\/(?:[a-zA-Z0-9._]+\/)?(p|reel|reels|tv)\/([a-zA-Z0-9_-]{5,40})(?:\/|$)/i
  );
  if (!match) return null;

  const rawType = match[1].toLowerCase();
  const type: 'p' | 'reel' | 'tv' =
    rawType === 'reels' ? 'reel' : (rawType as 'p' | 'reel' | 'tv');
  const code = match[2];

  const canonicalUrl = `https://www.instagram.com/${type}/${code}/`;
  const embedUrl = `https://www.instagram.com/${type}/${code}/embed/`;

  return { type, code, canonicalUrl, embedUrl };
}

/**
 * Validates an official Behold JSON Feed URL (prevents SSRF by strictly whitelisting feeds.behold.so).
 */
export function sanitizeInstagramFeedUrl(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    if (parsed.hostname.toLowerCase() !== 'feeds.behold.so') return '';
    if (!/^\/[a-zA-Z0-9_-]{8,64}\/?$/.test(parsed.pathname)) return '';
    return `https://feeds.behold.so${parsed.pathname.replace(/\/+$/, '')}`;
  } catch {
    return '';
  }
}
