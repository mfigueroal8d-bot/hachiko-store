import fs from 'fs';
import path from 'path';
import { Review } from '@/types';
import { getSupabaseAdmin } from './supabase';

const REVIEWS_FILE = path.join(process.cwd(), 'data', 'reviews.json');
const REVIEWS_KV_ID = 'product_reviews_v1';

function ensureLocalReviewsFile() {
  const dir = path.dirname(REVIEWS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(REVIEWS_FILE)) {
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

export async function getReviews(): Promise<Review[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    try {
      ensureLocalReviewsFile();
      const raw = JSON.parse(fs.readFileSync(REVIEWS_FILE, 'utf-8'));
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  // First try dedicated reviews table if created
  const { data: tableData, error: tableError } = await supabase
    .from('reviews')
    .select('*')
    .order('created_at', { ascending: false });

  if (!tableError && Array.isArray(tableData)) {
    return tableData.map((r: any) => ({
      id: r.id,
      author: r.author,
      instagramHandle: r.instagram_handle || undefined,
      rating: Number(r.rating) || 5,
      date: r.date || r.created_at,
      comment: r.comment,
      productName: r.product_name || 'Tienda Hachiko',
      productId: r.product_id || undefined,
      verified: Boolean(r.verified),
      photoUrl: r.photo_url || undefined,
    }));
  }

  // Graceful fallback to public site_texts document (reviews are public storefront content)
  const { data: kvData } = await supabase
    .from('site_texts')
    .select('data')
    .eq('id', REVIEWS_KV_ID)
    .single();

  const items = kvData?.data?.reviews;
  return Array.isArray(items) ? items : [];
}

export async function addReview(review: Review): Promise<Review> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    ensureLocalReviewsFile();
    const list = await getReviews();
    const updated = [review, ...list].slice(0, 200);
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(updated, null, 2), 'utf-8');
    return review;
  }

  // Try dedicated reviews table first
  const { error: insertError } = await supabase.from('reviews').insert({
    id: review.id,
    author: review.author,
    instagram_handle: review.instagramHandle || null,
    rating: review.rating,
    date: review.date,
    comment: review.comment,
    product_name: review.productName,
    product_id: review.productId || null,
    verified: review.verified,
    photo_url: review.photoUrl || null,
  });

  if (!insertError) {
    return review;
  }

  // Fallback to site_texts KV store so reviews persist immediately without manual SQL migration
  const current = await getReviews();
  const updated = [review, ...current].slice(0, 200);
  const { error: kvError } = await supabase
    .from('site_texts')
    .upsert({ id: REVIEWS_KV_ID, data: { reviews: updated } }, { onConflict: 'id' });

  if (kvError) {
    console.error('Supabase error saving review:', kvError.message);
    throw new Error('No pudimos guardar tu opinión en este momento.');
  }

  return review;
}

export async function deleteReview(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    ensureLocalReviewsFile();
    const list = await getReviews();
    const filtered = list.filter((r) => r.id !== id);
    if (filtered.length !== list.length) {
      fs.writeFileSync(REVIEWS_FILE, JSON.stringify(filtered, null, 2), 'utf-8');
      return true;
    }
    return false;
  }

  const { error: delError } = await supabase.from('reviews').delete().eq('id', id);
  if (!delError) {
    return true;
  }

  const current = await getReviews();
  const filtered = current.filter((r) => r.id !== id);
  if (filtered.length === current.length) return false;

  const { error: kvError } = await supabase
    .from('site_texts')
    .upsert({ id: REVIEWS_KV_ID, data: { reviews: filtered } }, { onConflict: 'id' });

  return !kvError;
}
