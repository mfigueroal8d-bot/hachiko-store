import { NextRequest, NextResponse } from 'next/server';
import { getReviews, deleteReview } from '@/lib/reviews-store';
import { isAdminRequest } from '@/lib/security/auth';
import { sanitizeString } from '@/lib/security/sanitize';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const reviews = await getReviews();
  return NextResponse.json({ reviews });
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = sanitizeString(searchParams.get('id'), 80);
  if (!id) {
    return NextResponse.json({ error: 'ID requerido' }, { status: 400 });
  }

  const deleted = await deleteReview(id);
  if (!deleted) {
    return NextResponse.json({ error: 'Opinión no encontrada' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
