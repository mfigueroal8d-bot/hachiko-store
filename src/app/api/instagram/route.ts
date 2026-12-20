import { NextRequest, NextResponse } from 'next/server';
import { getSiteTexts } from '@/lib/site-texts';
import { sanitizeInstagramFeedUrl } from '@/lib/instagram';
import { sanitizeUrl } from '@/lib/security/sanitize';

export const dynamic = 'force-dynamic';

export interface InstagramFeedPost {
  id: string;
  imageUrl: string;
  permalink: string;
  caption?: string;
  isVideo?: boolean;
  timestamp?: string;
}

type FeedSource = 'instagram_graph' | 'behold' | 'manual' | 'none';

const MAX_POSTS = 8;

async function fetchFromInstagramGraph(
  accessToken: string,
  bypassCache: boolean
): Promise<InstagramFeedPost[] | null> {
  try {
    const endpoint = `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=${MAX_POSTS}&access_token=${encodeURIComponent(
      accessToken
    )}`;
    const res = await fetch(endpoint, {
      ...(bypassCache ? { cache: 'no-store' as const } : { next: { revalidate: 900 } }),
    });
    if (!res.ok) return null;

    const json = await res.json();
    const rawList = Array.isArray(json?.data) ? json.data : [];
    const posts: InstagramFeedPost[] = rawList
      .map((item: any): InstagramFeedPost | null => {
        const mediaType = String(item?.media_type || '').toUpperCase();
        const isVideo = mediaType === 'VIDEO';
        const rawImg = isVideo ? item?.thumbnail_url || item?.media_url : item?.media_url || item?.thumbnail_url;
        const imageUrl = sanitizeUrl(rawImg, 1200);
        const permalink = sanitizeUrl(item?.permalink, 400);
        if (!imageUrl || !permalink) return null;

        return {
          id: String(item.id || permalink),
          imageUrl,
          permalink,
          caption: typeof item?.caption === 'string' ? item.caption.slice(0, 180) : undefined,
          isVideo,
          timestamp: typeof item?.timestamp === 'string' ? item.timestamp : undefined,
        };
      })
      .filter((p: InstagramFeedPost | null): p is InstagramFeedPost => Boolean(p))
      .sort((a: InstagramFeedPost, b: InstagramFeedPost) => {
        const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return tb - ta;
      })
      .slice(0, MAX_POSTS);

    return posts.length > 0 ? posts : null;
  } catch (err) {
    console.warn('Instagram Graph API fetch notice:', err);
    return null;
  }
}

async function fetchFromBehold(
  feedUrl: string,
  bypassCache: boolean
): Promise<InstagramFeedPost[] | null> {
  const safeFeedUrl = sanitizeInstagramFeedUrl(feedUrl);
  if (!safeFeedUrl) return null;

  try {
    const res = await fetch(safeFeedUrl, {
      headers: { Accept: 'application/json' },
      ...(bypassCache ? { cache: 'no-store' as const } : { next: { revalidate: 900 } }),
    });
    if (!res.ok) return null;

    const json = await res.json();
    const rawList = Array.isArray(json)
      ? json
      : Array.isArray(json?.posts)
      ? json.posts
      : [];

    const posts: InstagramFeedPost[] = rawList
      .map((item: any): InstagramFeedPost | null => {
        const mediaType = String(item?.mediaType || item?.media_type || '').toUpperCase();
        const isVideo = Boolean(item?.isReel) || mediaType === 'VIDEO';
        // Prefer Behold's fast CDN thumbnails (work for both Photos and Reels, never expire)
        const rawImg =
          item?.sizes?.medium?.mediaUrl ||
          item?.sizes?.large?.mediaUrl ||
          item?.sizes?.small?.mediaUrl ||
          (isVideo ? item?.thumbnailUrl || item?.mediaUrl : item?.mediaUrl || item?.thumbnailUrl);

        const imageUrl = sanitizeUrl(rawImg, 1200);
        const permalink = sanitizeUrl(item?.permalink, 400);
        if (!imageUrl || !permalink) return null;

        return {
          id: String(item.id || permalink),
          imageUrl,
          permalink,
          caption: typeof item?.caption === 'string' ? item.caption.slice(0, 180) : undefined,
          isVideo,
          timestamp: typeof item?.timestamp === 'string' ? item.timestamp : undefined,
        };
      })
      .filter((p: InstagramFeedPost | null): p is InstagramFeedPost => Boolean(p))
      .sort((a: InstagramFeedPost, b: InstagramFeedPost) => {
        const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return tb - ta;
      })
      .slice(0, MAX_POSTS);

    return posts.length > 0 ? posts : null;
  } catch (err) {
    console.warn('Behold Instagram feed fetch notice:', err);
    return null;
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const bypassCache = searchParams.get('refresh') === '1';

  const siteTexts = await getSiteTexts();
  const profileUrl = siteTexts.instagramUrl || 'https://www.instagram.com/tiendahachiko.cl/';
  const handle = siteTexts.instagramHandle || '@tiendahachiko.cl';

  let source: FeedSource = 'none';
  let posts: InstagramFeedPost[] = [];

  // 1. Official Meta Instagram Graph API (if token configured in Vercel)
  const igToken = (process.env.INSTAGRAM_ACCESS_TOKEN || '').trim();
  if (igToken) {
    const graphPosts = await fetchFromInstagramGraph(igToken, bypassCache);
    if (graphPosts && graphPosts.length > 0) {
      posts = graphPosts;
      source = 'instagram_graph';
    }
  }

  // 2. Official Behold JSON Feed (env var or configured directly inside /admin)
  if (posts.length === 0) {
    const feedUrl = (process.env.INSTAGRAM_FEED_URL || siteTexts.instagramFeedUrl || '').trim();
    if (feedUrl) {
      const beholdPosts = await fetchFromBehold(feedUrl, bypassCache);
      if (beholdPosts && beholdPosts.length > 0) {
        posts = beholdPosts;
        source = 'behold';
      }
    }
  }

  // 3. Automatic Graceful Fallback to manual ordered 8-post gallery from /admin
  if (posts.length === 0 && Array.isArray(siteTexts.instagramImages) && siteTexts.instagramImages.length > 0) {
    const links =
      siteTexts.instagramImageLinks && typeof siteTexts.instagramImageLinks === 'object'
        ? siteTexts.instagramImageLinks
        : {};
    posts = siteTexts.instagramImages
      .map((u) => (typeof u === 'string' ? u.trim() : ''))
      .filter(Boolean)
      .slice(0, MAX_POSTS)
      .map((imgUrl, idx) => ({
        id: `manual-${idx}-${imgUrl.slice(-12)}`,
        imageUrl: imgUrl,
        permalink: links[imgUrl] || profileUrl,
      }));
    if (posts.length > 0) {
      source = 'manual';
    }
  }

  return NextResponse.json(
    {
      source,
      handle,
      profileUrl,
      count: posts.length,
      posts,
    },
    {
      headers: {
        'Cache-Control': bypassCache
          ? 'no-store'
          : 'public, s-maxage=300, stale-while-revalidate=600',
      },
    }
  );
}
