import { NextResponse } from 'next/server';
import { getStoreProducts, getStoreCategories } from '@/lib/products-store';
import { getReviews } from '@/lib/reviews-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [products, categories, reviews] = await Promise.all([
    getStoreProducts(),
    getStoreCategories(),
    getReviews(),
  ]);

  // Compute live real rating and review count per product from customer reviews
  const enrichedProducts = products.map((product) => {
    const matching = reviews.filter(
      (r) =>
        (r.productId && r.productId === product.id) ||
        r.productName.toLowerCase() === product.name.toLowerCase()
    );
    if (matching.length === 0) {
      return { ...product, rating: 0, reviewsCount: 0 };
    }
    const avg =
      Math.round((matching.reduce((sum, r) => sum + (r.rating || 5), 0) / matching.length) * 10) /
      10;
    return {
      ...product,
      rating: avg,
      reviewsCount: matching.length,
    };
  });

  return NextResponse.json(
    { products: enrichedProducts, categories },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' } }
  );
}
