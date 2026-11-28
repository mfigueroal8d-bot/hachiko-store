import { NextResponse } from 'next/server';
import { getStoreProducts, getStoreCategories } from '@/lib/products-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const products = getStoreProducts();
  const categories = getStoreCategories();
  return NextResponse.json({ products, categories });
}
