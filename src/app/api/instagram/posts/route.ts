import { NextResponse } from 'next/server';
import { getSiteTexts } from '@/lib/site-texts';
import { resolveInstagramPosts } from '@/lib/instagram-media';

export const dynamic = 'force-dynamic';

export async function GET() {
  const texts = await getSiteTexts();
  const urls = Array.isArray(texts.instagramPosts) ? texts.instagramPosts : [];
  const posts = await resolveInstagramPosts(urls);

  return NextResponse.json(
    { posts },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=900',
      },
    }
  );
}
