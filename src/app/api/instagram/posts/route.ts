import { NextRequest, NextResponse } from 'next/server';
import { getSiteTexts } from '@/lib/site-texts';
import { resolveInstagramPosts } from '@/lib/instagram-media';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const bypass = Boolean(searchParams.get('t') || searchParams.get('refresh'));

  const texts = await getSiteTexts();
  const urls = Array.isArray(texts.instagramPosts) ? texts.instagramPosts : [];
  const posts = await resolveInstagramPosts(urls, {
    customVideos: texts.instagramPostVideos || {},
    beholdFeedUrl: texts.instagramFeedUrl,
  });

  return NextResponse.json(
    { posts },
    {
      headers: {
        'Cache-Control': bypass
          ? 'no-store, no-cache, must-revalidate, max-age=0'
          : 'public, s-maxage=120, stale-while-revalidate=600',
      },
    }
  );
}
