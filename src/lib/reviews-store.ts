import fs from 'fs';
import path from 'path';
import { Review, ReviewFit } from '@/types';
import { getSupabaseAdmin } from './supabase';

const REVIEWS_FILE = path.join(process.cwd(), 'data', 'reviews.json');
const REVIEWS_KV_ID = 'product_reviews_v1';
const REVIEWS_META_KV_ID = 'product_reviews_meta_v1';

interface ReviewExtraMeta {
  sizePurchased?: string;
  colorPurchased?: string;
  fit?: ReviewFit;
  helpfulCount?: number;
}

function ensureLocalReviewsFile() {
  const dir = path.dirname(REVIEWS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(REVIEWS_FILE)) {
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

async function getReviewsMetaMap(): Promise<Record<string, ReviewExtraMeta>> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return {};
  try {
    const { data } = await supabase
      .from('site_texts')
      .select('data')
      .eq('id', REVIEWS_META_KV_ID)
      .single();
    const map = data?.data?.meta;
    return map && typeof map === 'object' ? (map as Record<string, ReviewExtraMeta>) : {};
  } catch {
    return {};
  }
}

async function saveReviewsMetaMap(map: Record<string, ReviewExtraMeta>): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;
  try {
    await supabase
      .from('site_texts')
      .upsert({ id: REVIEWS_META_KV_ID, data: { meta: map } }, { onConflict: 'id' });
  } catch (err) {
    console.warn('Reviews meta save notice:', err);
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

  const [{ data: tableData, error: tableError }, metaMap] = await Promise.all([
    supabase.from('reviews').select('*').order('created_at', { ascending: false }),
    getReviewsMetaMap(),
  ]);

  if (!tableError && Array.isArray(tableData)) {
    return tableData.map((r: any) => {
      const extra = metaMap[r.id] || {};
      return {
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
        sizePurchased: r.size_purchased || extra.sizePurchased || undefined,
        colorPurchased: r.color_purchased || extra.colorPurchased || undefined,
        fit: (r.fit || extra.fit || undefined) as ReviewFit | undefined,
        helpfulCount: Number(r.helpful_count ?? extra.helpfulCount ?? 0) || 0,
      };
    });
  }

  // Graceful fallback to site_texts KV store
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
    const updated = [review, ...list].slice(0, 300);
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(updated, null, 2), 'utf-8');
    return review;
  }

  // Insert into dedicated reviews table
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
    // Persist Shein-style extra metadata (fit, sizePurchased, colorPurchased, helpfulCount) without requiring SQL alter
    if (review.sizePurchased || review.colorPurchased || review.fit || review.helpfulCount) {
      const map = await getReviewsMetaMap();
      map[review.id] = {
        ...(review.sizePurchased ? { sizePurchased: review.sizePurchased } : {}),
        ...(review.colorPurchased ? { colorPurchased: review.colorPurchased } : {}),
        ...(review.fit ? { fit: review.fit } : {}),
        helpfulCount: review.helpfulCount || 0,
      };
      await saveReviewsMetaMap(map);
    }
    return review;
  }

  // Fallback to site_texts KV store
  const current = await getReviews();
  const updated = [review, ...current].slice(0, 300);
  const { error: kvError } = await supabase
    .from('site_texts')
    .upsert({ id: REVIEWS_KV_ID, data: { reviews: updated } }, { onConflict: 'id' });

  if (kvError) {
    console.error('Supabase error saving review:', kvError.message);
    throw new Error('No pudimos guardar tu opinión en este momento.');
  }

  return review;
}

export async function incrementReviewHelpful(id: string): Promise<number | null> {
  const reviews = await getReviews();
  const target = reviews.find((r) => r.id === id);
  if (!target) return null;

  const nextCount = (target.helpfulCount || 0) + 1;
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    ensureLocalReviewsFile();
    const updated = reviews.map((r) => (r.id === id ? { ...r, helpfulCount: nextCount } : r));
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(updated, null, 2), 'utf-8');
    return nextCount;
  }

  const map = await getReviewsMetaMap();
  map[id] = {
    ...(map[id] || {}),
    ...(target.sizePurchased ? { sizePurchased: target.sizePurchased } : {}),
    ...(target.colorPurchased ? { colorPurchased: target.colorPurchased } : {}),
    ...(target.fit ? { fit: target.fit } : {}),
    helpfulCount: nextCount,
  };
  await saveReviewsMetaMap(map);
  return nextCount;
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
    const map = await getReviewsMetaMap();
    if (map[id]) {
      delete map[id];
      await saveReviewsMetaMap(map);
    }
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

export interface ProductReviewStats {
  average: number;
  total: number;
  withPhotosCount: number;
  verifiedCount: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  fitSummary: {
    small: number;
    true_to_size: number;
    large: number;
    total: number;
  };
}

export function computeReviewStats(list: Review[]): ProductReviewStats {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const fitSummary = { small: 0, true_to_size: 0, large: 0, total: 0 };
  let sum = 0;
  let withPhotosCount = 0;
  let verifiedCount = 0;

  for (const r of list) {
    const star = Math.min(5, Math.max(1, Math.round(r.rating || 5))) as 1 | 2 | 3 | 4 | 5;
    distribution[star] += 1;
    sum += star;
    if (r.photoUrl) withPhotosCount += 1;
    if (r.verified) verifiedCount += 1;
    if (r.fit === 'small' || r.fit === 'true_to_size' || r.fit === 'large') {
      fitSummary[r.fit] += 1;
      fitSummary.total += 1;
    }
  }

  const total = list.length;
  const average = total > 0 ? Math.round((sum / total) * 10) / 10 : 0;

  return {
    average,
    total,
    withPhotosCount,
    verifiedCount,
    distribution,
    fitSummary,
  };
}
