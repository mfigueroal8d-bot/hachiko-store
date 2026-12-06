import { NextResponse } from 'next/server';
import { getStoreProducts, getStoreCategories } from '@/lib/products-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [products, categories] = await Promise.all([
    getStoreProducts(),
    getStoreCategories(),
  ]);
  return NextResponse.json(
    { products, categories },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' } }
  );
}
