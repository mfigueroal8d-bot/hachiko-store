import { NextRequest, NextResponse } from 'next/server';
import { getSiteTexts } from '@/lib/site-texts';
import { parseInstagramPostUrl } from '@/lib/instagram';
import { getRawInstagramMedia, isAllowedInstagramCdnUrl } from '@/lib/instagram-media';

export const dynamic = 'force-dynamic';

const VALID_TYPES = new Set(['p', 'reel', 'tv']);
const CODE_REGEX = /^[a-zA-Z0-9_-]{5,40}$/;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const type = (searchParams.get('type') || '').toLowerCase();
  const code = (searchParams.get('code') || '').trim();
  const slideIdx = Number.parseInt(searchParams.get('slide') || '0', 10);
  const kind = (searchParams.get('kind') || 'image').toLowerCase();

  if (
    !VALID_TYPES.has(type) ||
    !CODE_REGEX.test(code) ||
    Number.isNaN(slideIdx) ||
    slideIdx < 0 ||
    slideIdx > 15 ||
    !['image', 'video', 'poster'].includes(kind)
  ) {
    return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 });
  }

  // Security: Only serve media for Instagram posts actually configured by the store owner
  const texts = await getSiteTexts();
  const allowedPosts = (Array.isArray(texts.instagramPosts) ? texts.instagramPosts : [])
    .map((u) => parseInstagramPostUrl(u))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const matchedPost = allowedPosts.find((p) => p.code === code && p.type === type);
  if (!matchedPost) {
    return NextResponse.json({ error: 'Publicación no autorizada' }, { status: 404 });
  }

  let raw = await getRawInstagramMedia(matchedPost);
  let targetSlide = raw.slides[slideIdx];
  let upstreamUrl =
    kind === 'poster' ? targetSlide?.poster || targetSlide?.url : targetSlide?.url;

  if (!upstreamUrl || !isAllowedInstagramCdnUrl(upstreamUrl)) {
    // One fresh retry in case cached CDN signature expired
    raw = await getRawInstagramMedia(matchedPost, true);
    targetSlide = raw.slides[slideIdx];
    upstreamUrl =
      kind === 'poster' ? targetSlide?.poster || targetSlide?.url : targetSlide?.url;
  }

  if (!upstreamUrl || !isAllowedInstagramCdnUrl(upstreamUrl)) {
    return NextResponse.json({ error: 'Contenido no disponible' }, { status: 404 });
  }

  try {
    const fetchHeaders: Record<string, string> = {
      'User-Agent': 'curl/8.4.0',
      Accept: kind === 'video' ? 'video/*,*/*;q=0.8' : 'image/avif,image/webp,image/*,*/*;q=0.8',
    };
    const rangeHeader = req.headers.get('range');
    if (rangeHeader && kind === 'video') {
      fetchHeaders.Range = rangeHeader;
    }

    const upstreamRes = await fetch(upstreamUrl, {
      headers: fetchHeaders,
      cache: 'no-store',
    });

    if (!upstreamRes.ok && upstreamRes.status !== 206) {
      return NextResponse.json({ error: 'No se pudo cargar la imagen' }, { status: 502 });
    }

    const contentType =
      upstreamRes.headers.get('content-type') ||
      (kind === 'video' ? 'video/mp4' : 'image/jpeg');

    const responseHeaders = new Headers({
      'Content-Type': contentType,
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
      'X-Content-Type-Options': 'nosniff',
    });

    const contentLength = upstreamRes.headers.get('content-length');
    if (contentLength) responseHeaders.set('Content-Length', contentLength);
    const contentRange = upstreamRes.headers.get('content-range');
    if (contentRange) responseHeaders.set('Content-Range', contentRange);
    const acceptRanges = upstreamRes.headers.get('accept-ranges');
    if (acceptRanges) responseHeaders.set('Accept-Ranges', acceptRanges);

    return new NextResponse(upstreamRes.body, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json({ error: 'Error cargando contenido' }, { status: 502 });
  }
}
