import { NextRequest, NextResponse } from 'next/server';
import { getReviews, addReview } from '@/lib/reviews-store';
import { rateLimit } from '@/lib/security/rateLimit';
import { sanitizeString } from '@/lib/security/sanitize';
import { Review } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  const reviews = await getReviews();
  return NextResponse.json(
    { reviews },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' } }
  );
}

export async function POST(req: NextRequest) {
  const limiter = rateLimit(req, 3, 60000);
  if (!limiter.success) {
    return NextResponse.json(
      { error: 'Por favor espera un momento antes de enviar otra opinión.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();

    // Honeypot anti-bot check
    if (body?.website || body?.company) {
      return NextResponse.json({ success: true });
    }

    const author = sanitizeString(body.author, 60);
    const comment = sanitizeString(body.comment, 600);
    const productName = sanitizeString(body.productName || 'Experiencia Hachiko', 100);
    const productId = body.productId ? sanitizeString(body.productId, 80) : undefined;
    const rawHandle = sanitizeString(body.instagramHandle || '', 40).replace(/^@+/, '');
    const instagramHandle = rawHandle ? `@${rawHandle.replace(/[^a-zA-Z0-9._]/g, '')}` : undefined;
    const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)));

    if (!author || author.length < 2) {
      return NextResponse.json({ error: 'Ingresa tu nombre.' }, { status: 400 });
    }
    if (!comment || comment.length < 6) {
      return NextResponse.json(
        { error: 'Cuéntanos un poco más en tu opinión (mínimo 6 caracteres).' },
        { status: 400 }
      );
    }

    // Block URL/link spam in public reviews
    const urlPattern = /(https?:\/\/|www\.|\.[a-z]{2,}\/)/i;
    if (urlPattern.test(comment) || urlPattern.test(author)) {
      return NextResponse.json(
        { error: 'Por seguridad, no se permiten enlaces en las opiniones.' },
        { status: 400 }
      );
    }

    // Block exact duplicate spam submissions
    const existingReviews = await getReviews();
    const normalizedComment = comment.toLowerCase();
    if (existingReviews.some((r) => r.comment.toLowerCase() === normalizedComment)) {
      return NextResponse.json(
        { error: 'Esta opinión ya fue publicada.' },
        { status: 409 }
      );
    }

    const review: Review = {
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      author,
      instagramHandle,
      rating,
      date: new Date().toLocaleDateString('es-CL', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
      comment,
      productName,
      productId,
      verified: false,
    };

    const saved = await addReview(review);
    return NextResponse.json({ success: true, review: saved });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Error al publicar tu opinión.' },
      { status: 500 }
    );
  }
}
