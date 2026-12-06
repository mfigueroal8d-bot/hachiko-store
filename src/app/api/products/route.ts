import { NextResponse } from 'next/server';
import { getStoreProducts, getStoreCategories } from '@/lib/products-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [products, categories] = await Promise.all([
    getStoreProducts(),
    getStoreCategories(),
  ]);
  return NextResponse.json({ products, categories });
}
