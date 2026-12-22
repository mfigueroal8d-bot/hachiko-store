import { parseInstagramPostUrl, ParsedInstagramPost, sanitizeInstagramFeedUrl } from './instagram';
import { sanitizeUrl } from './security/sanitize';

export interface RawInstagramSlide {
  kind: 'image' | 'video';
  url: string;
  poster?: string;
}

export interface CachedInstagramMedia {
  expiresAt: number;
  copyrightBlocked: boolean;
  slides: RawInstagramSlide[];
}

export interface ResolvedInstagramSlide {
  kind: 'image' | 'video';
  mediaUrl: string;
  posterUrl?: string;
}

export interface ResolvedInstagramPost {
  type: 'p' | 'reel' | 'tv';
  code: string;
  canonicalUrl: string;
  embedUrl: string;
  isReel: boolean;
  copyrightBlocked: boolean;
  hasCustomVideo?: boolean;
  slides: ResolvedInstagramSlide[];
}

const CACHE_TTL_MS = 20 * 60 * 1000; // 20 minutes
const EMPTY_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes for transient failures
const mediaCache = new Map<string, CachedInstagramMedia>();

let officialVideoMapCache: { expiresAt: number; videosByCode: Map<string, { videoUrl: string; posterUrl?: string }> } | null = null;

/**
 * Strictly validates that an upstream media URL belongs to Instagram's official CDNs.
 */
export function isAllowedInstagramCdnUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length > 2048) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host.endsWith('.fbcdn.net') ||
      host === 'fbcdn.net' ||
      host.endsWith('.cdninstagram.com') ||
      host === 'cdninstagram.com'
    );
  } catch {
    return false;
  }
}

function unescapeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function extractSlidesFromEmbedHtml(html: string): {
  slides: RawInstagramSlide[];
  copyrightBlocked: boolean;
} {
  const slides: RawInstagramSlide[] = [];
  let copyrightBlocked = false;

  // 1. Try structured `contextJSON` (contains full carousel slides, video URLs, and HD display_url)
  const ctxMatch = html.match(/"contextJSON":"((?:[^"\\]|\\.)*)"/);
  if (ctxMatch && ctxMatch[1]) {
    try {
      const decoded = JSON.parse(`"${ctxMatch[1]}"`);
      const parsed = JSON.parse(decoded);
      copyrightBlocked = Boolean(parsed?.context?.copyright_blocked);

      const sm = parsed?.gql_data?.shortcode_media;
      if (sm) {
        const edges = Array.isArray(sm.edge_sidecar_to_children?.edges)
          ? sm.edge_sidecar_to_children.edges
          : [];

        if (edges.length > 0) {
          for (const edge of edges) {
            const node = edge?.node;
            if (!node) continue;
            const img = isAllowedInstagramCdnUrl(node.display_url) ? node.display_url : '';
            const vid = node.is_video && isAllowedInstagramCdnUrl(node.video_url) ? node.video_url : '';
            if (vid) {
              slides.push({ kind: 'video', url: vid, poster: img || undefined });
            } else if (img) {
              slides.push({ kind: 'image', url: img });
            }
          }
        } else {
          const img = isAllowedInstagramCdnUrl(sm.display_url) ? sm.display_url : '';
          const vid = sm.is_video && isAllowedInstagramCdnUrl(sm.video_url) ? sm.video_url : '';
          if (vid) {
            slides.push({ kind: 'video', url: vid, poster: img || undefined });
          } else if (img) {
            slides.push({ kind: 'image', url: img });
          }
        }
      }
    } catch {
      // Fall through to HTML fallback below
    }
  }

  // 2. Fallback: extract `EmbeddedMediaImage` directly from static embed HTML (single-image posts)
  if (slides.length === 0) {
    const imgRegex = /<img[^>]+class="[^"]*EmbeddedMediaImage[^"]*"[^>]+src="([^"]+)"/gi;
    let match: RegExpExecArray | null;
    while ((match = imgRegex.exec(html)) !== null) {
      const candidate = unescapeHtmlEntities(match[1]);
      if (isAllowedInstagramCdnUrl(candidate) && !slides.some((s) => s.url === candidate)) {
        slides.push({ kind: 'image', url: candidate });
      }
    }
  }

  return { slides: slides.slice(0, 12), copyrightBlocked };
}

/**
 * Optionally resolves owner's own Reel/Video MP4 URLs when official Meta Graph API
 * (`INSTAGRAM_ACCESS_TOKEN`) or Behold (`INSTAGRAM_FEED_URL`) is configured.
 */
async function getOfficialVideoUrlsByCode(
  beholdFeedUrl?: string
): Promise<Map<string, { videoUrl: string; posterUrl?: string }>> {
  if (officialVideoMapCache && officialVideoMapCache.expiresAt > Date.now()) {
    return officialVideoMapCache.videosByCode;
  }

  const map = new Map<string, { videoUrl: string; posterUrl?: string }>();
  const igToken = (process.env.INSTAGRAM_ACCESS_TOKEN || '').trim();

  if (igToken) {
    try {
      const endpoint = `https://graph.instagram.com/me/media?fields=id,media_type,media_url,thumbnail_url,permalink&limit=30&access_token=${encodeURIComponent(
        igToken
      )}`;
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json?.data) ? json.data : [];
        for (const item of list) {
          if (String(item?.media_type || '').toUpperCase() !== 'VIDEO') continue;
          const parsed = parseInstagramPostUrl(item?.permalink);
          const videoUrl = sanitizeUrl(item?.media_url, 2000);
          const posterUrl = sanitizeUrl(item?.thumbnail_url, 2000) || undefined;
          if (parsed && videoUrl) {
            map.set(parsed.code, { videoUrl, posterUrl });
          }
        }
      }
    } catch {
      // ignore transient graph errors
    }
  }

  const safeBehold = sanitizeInstagramFeedUrl(process.env.INSTAGRAM_FEED_URL || beholdFeedUrl || '');
  if (map.size === 0 && safeBehold) {
    try {
      const res = await fetch(safeBehold, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json) ? json : Array.isArray(json?.posts) ? json.posts : [];
        for (const item of list) {
          const mediaType = String(item?.mediaType || item?.media_type || '').toUpperCase();
          if (mediaType !== 'VIDEO' && !item?.isReel) continue;
          const parsed = parseInstagramPostUrl(item?.permalink);
          const videoUrl = sanitizeUrl(item?.mediaUrl || item?.media_url, 2000);
          const posterUrl =
            sanitizeUrl(
              item?.sizes?.medium?.mediaUrl || item?.thumbnailUrl || item?.thumbnail_url,
              2000
            ) || undefined;
          if (parsed && videoUrl) {
            map.set(parsed.code, { videoUrl, posterUrl });
          }
        }
      }
    } catch {
      // ignore transient feed errors
    }
  }

  officialVideoMapCache = {
    expiresAt: Date.now() + (map.size > 0 ? CACHE_TTL_MS : EMPTY_CACHE_TTL_MS),
    videosByCode: map,
  };
  return map;
}

/**
 * Fetches and caches the raw Instagram CDN media URLs for a given post/reel shortcode.
 */
export async function getRawInstagramMedia(
  post: ParsedInstagramPost,
  bypassCache = false
): Promise<CachedInstagramMedia> {
  const cacheKey = `${post.type}:${post.code}`;
  const cached = mediaCache.get(cacheKey);
  if (!bypassCache && cached && cached.expiresAt > Date.now()) {
    return cached;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(post.embedUrl, {
      headers: {
        'User-Agent': 'curl/8.4.0',
        Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-CL,es;q=0.9,en;q=0.8',
      },
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const fallback: CachedInstagramMedia = {
        expiresAt: Date.now() + EMPTY_CACHE_TTL_MS,
        copyrightBlocked: false,
        slides: [],
      };
      mediaCache.set(cacheKey, fallback);
      return fallback;
    }

    const html = await res.text();
    const extracted = extractSlidesFromEmbedHtml(html);

    const entry: CachedInstagramMedia = {
      expiresAt: Date.now() + (extracted.slides.length > 0 ? CACHE_TTL_MS : EMPTY_CACHE_TTL_MS),
      copyrightBlocked: extracted.copyrightBlocked,
      slides: extracted.slides,
    };
    mediaCache.set(cacheKey, entry);
    return entry;
  } catch {
    const fallback: CachedInstagramMedia = {
      expiresAt: Date.now() + EMPTY_CACHE_TTL_MS,
      copyrightBlocked: false,
      slides: [],
    };
    mediaCache.set(cacheKey, fallback);
    return fallback;
  }
}

export async function resolveInstagramPosts(
  urls: string[],
  options?: {
    customVideos?: Record<string, string>;
    beholdFeedUrl?: string;
  }
): Promise<ResolvedInstagramPost[]> {
  const parsed = urls
    .map((u) => parseInstagramPostUrl(u))
    .filter((p): p is ParsedInstagramPost => Boolean(p))
    .slice(0, 8);

  const customVideos = options?.customVideos || {};
  const officialVideos = await getOfficialVideoUrlsByCode(options?.beholdFeedUrl);

  const results = await Promise.all(
    parsed.map(async (post): Promise<ResolvedInstagramPost> => {
      const raw = await getRawInstagramMedia(post);
      const baseSlides: ResolvedInstagramSlide[] = raw.slides.map((s, idx) => ({
        kind: s.kind,
        mediaUrl: `/api/instagram/media?type=${encodeURIComponent(post.type)}&code=${encodeURIComponent(
          post.code
        )}&slide=${idx}&kind=${s.kind}`,
        posterUrl:
          s.kind === 'video' && s.poster
            ? `/api/instagram/media?type=${encodeURIComponent(post.type)}&code=${encodeURIComponent(
                post.code
              )}&slide=${idx}&kind=poster`
            : undefined,
      }));

      const coverPosterUrl =
        baseSlides[0]?.posterUrl ||
        (baseSlides[0]?.kind === 'image' ? baseSlides[0].mediaUrl : undefined);

      // Priority 1: Store owner's directly uploaded MP4/MOV clip in Supabase Storage (instant autoplay!)
      const customVideoUrl = sanitizeUrl(customVideos[post.canonicalUrl], 1000);
      if (customVideoUrl) {
        return {
          type: post.type,
          code: post.code,
          canonicalUrl: post.canonicalUrl,
          embedUrl: post.embedUrl,
          isReel: true,
          copyrightBlocked: false,
          hasCustomVideo: true,
          slides: [
            {
              kind: 'video',
              mediaUrl: customVideoUrl,
              posterUrl: coverPosterUrl,
            },
          ],
        };
      }

      // Priority 2: Official Meta Graph API / Behold video stream if connected
      const officialVideo = officialVideos.get(post.code);
      const hasEmbedVideo = baseSlides.some((s) => s.kind === 'video');
      if (!hasEmbedVideo && officialVideo?.videoUrl) {
        return {
          type: post.type,
          code: post.code,
          canonicalUrl: post.canonicalUrl,
          embedUrl: post.embedUrl,
          isReel: true,
          copyrightBlocked: false,
          hasCustomVideo: false,
          slides: [
            {
              kind: 'video',
              mediaUrl: officialVideo.videoUrl,
              posterUrl: coverPosterUrl || officialVideo.posterUrl,
            },
          ],
        };
      }

      return {
        type: post.type,
        code: post.code,
        canonicalUrl: post.canonicalUrl,
        embedUrl: post.embedUrl,
        isReel:
          post.type === 'reel' ||
          post.type === 'tv' ||
          baseSlides.some((s) => s.kind === 'video'),
        copyrightBlocked: raw.copyrightBlocked,
        hasCustomVideo: false,
        slides: baseSlides,
      };
    })
  );

  return results;
}
