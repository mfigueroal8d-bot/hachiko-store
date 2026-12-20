import { NextRequest, NextResponse } from 'next/server';
import {
  getReviews,
  addReview,
  incrementReviewHelpful,
  computeReviewStats,
} from '@/lib/reviews-store';
import { getOrderById, hasOrderBeenPaid } from '@/lib/orders';
import { rateLimit } from '@/lib/security/rateLimit';
import { sanitizeString, sanitizeUrl } from '@/lib/security/sanitize';
import { Review, ReviewFit } from '@/types';

export const dynamic = 'force-dynamic';

const VALID_FITS: ReviewFit[] = ['small', 'true_to_size', 'large'];

function isAllowedReviewPhotoUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/uploads/reviews/')) return true;
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  if (supabaseUrl && url.startsWith(`${supabaseUrl}/storage/v1/object/public/product-images/reviews/`)) {
    return true;
  }
  return false;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const productId = sanitizeString(searchParams.get('productId') || '', 80);
  const productName = sanitizeString(searchParams.get('productName') || '', 120).toLowerCase();

  const allReviews = await getReviews();
  const filtered =
    productId || productName
      ? allReviews.filter((r) => {
          if (productId && r.productId && r.productId === productId) return true;
          if (productName && r.productName.toLowerCase() === productName) return true;
          return false;
        })
      : allReviews;

  return NextResponse.json(
    {
      reviews: filtered,
      stats: computeReviewStats(filtered),
    },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' } }
  );
}

export async function POST(req: NextRequest) {
  const limiter = rateLimit(req, 4, 60000);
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

    let sizePurchased = body.sizePurchased ? sanitizeString(body.sizePurchased, 20) : undefined;
    let colorPurchased = body.colorPurchased ? sanitizeString(body.colorPurchased, 30) : undefined;
    const fit: ReviewFit | undefined = VALID_FITS.includes(body.fit)
      ? (body.fit as ReviewFit)
      : undefined;

    const rawPhotoUrl = body.photoUrl ? sanitizeUrl(body.photoUrl, 600) : '';
    const photoUrl = isAllowedReviewPhotoUrl(rawPhotoUrl) ? rawPhotoUrl : undefined;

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

    // Automatic Verified Purchase Check via optional Order Number (e.g. HACH-4170)
    let verified = false;
    const rawOrderNumber = sanitizeString(body.orderNumber || '', 40).toUpperCase();
    if (rawOrderNumber && rawOrderNumber.length >= 4) {
      const matchedOrder = await getOrderById(rawOrderNumber).catch(() => null);
      if (matchedOrder && hasOrderBeenPaid(matchedOrder)) {
        if (!productId) {
          verified = true;
        } else {
          const matchedItem = matchedOrder.items.find(
            (it) =>
              it.productId === productId ||
              it.product?.name?.toLowerCase() === productName.toLowerCase()
          );
          if (matchedItem) {
            verified = true;
            if (!sizePurchased && matchedItem.selectedSize) {
              sizePurchased = matchedItem.selectedSize;
            }
            if (!colorPurchased && matchedItem.selectedColor?.name) {
              colorPurchased = matchedItem.selectedColor.name;
            }
          }
        }
      }
    }

    const review: Review = {
      id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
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
      verified,
      photoUrl,
      sizePurchased,
      colorPurchased,
      fit,
      helpfulCount: 0,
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

export async function PATCH(req: NextRequest) {
  const limiter = rateLimit(req, 20, 60000);
  if (!limiter.success) {
    return NextResponse.json({ error: 'Demasiadas solicitudes.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const id = sanitizeString(body?.id || '', 80);
    if (!id) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }
    const helpfulCount = await incrementReviewHelpful(id);
    if (helpfulCount === null) {
      return NextResponse.json({ error: 'Reseña no encontrada' }, { status: 404 });
    }
    return NextResponse.json({ success: true, helpfulCount });
  } catch {
    return NextResponse.json({ error: 'Error al registrar voto.' }, { status: 500 });
  }
}
