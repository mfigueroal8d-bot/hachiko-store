import { NextRequest, NextResponse } from 'next/server';
import { getStoreProducts, getStoreCategories, saveProduct, deleteProduct } from '@/lib/products-store';
import { Product } from '@/types';
import { sanitizeString } from '@/lib/security/sanitize';

export async function GET() {
  const products = getStoreProducts();
  const categories = getStoreCategories();
  return NextResponse.json({ products, categories });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { product } = body as { product: Product };

    if (!product || !product.name || !product.price || !product.category) {
      return NextResponse.json({ error: 'Faltan campos obligatorios de la prenda.' }, { status: 400 });
    }

    // Sanitize and validate product
    const sanitizedProduct: Product = {
      id: product.id || `hachiko-${Date.now()}`,
      name: sanitizeString(product.name, 100),
      slug: sanitizeString(
        product.slug || product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        100
      ),
      price: Math.max(100, Math.round(Number(product.price) || 0)),
      originalPrice: product.originalPrice ? Math.max(0, Math.round(Number(product.originalPrice))) : undefined,
      category: sanitizeString(product.category, 50) as any,
      categoryLabel: sanitizeString(product.categoryLabel || product.category, 50),
      images: Array.isArray(product.images) && product.images.length > 0
        ? product.images.map((img) => sanitizeString(img, 500))
        : ['https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1000&auto=format&fit=crop&q=80'],
      sizes: Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes : ['S', 'M', 'L'],
      colors: Array.isArray(product.colors) && product.colors.length > 0
        ? product.colors
        : [{ name: 'Negro', hex: '#000000' }],
      description: sanitizeString(product.description || '', 1000),
      details: Array.isArray(product.details) ? product.details.map((d) => sanitizeString(d, 200)) : [],
      careInstructions: Array.isArray(product.careInstructions)
        ? product.careInstructions.map((c) => sanitizeString(c, 200))
        : ['Lavar con agua fría', 'Secar a la sombra'],
      isNewArrival: Boolean(product.isNewArrival),
      isBestSeller: Boolean(product.isBestSeller),
      inStock: product.inStock !== false,
      rating: product.rating || 5.0,
      reviewsCount: product.reviewsCount || 0,
      madeIn: sanitizeString(product.madeIn || 'Hecho en Chile', 50),
    };

    const saved = saveProduct(sanitizedProduct);
    return NextResponse.json({ success: true, product: saved });
  } catch (err: any) {
    console.error('Error saving product:', err);
    return NextResponse.json({ error: err.message || 'Error al guardar la prenda' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID de prenda requerido' }, { status: 400 });
    }

    const deleted = deleteProduct(id);
    if (!deleted) {
      return NextResponse.json({ error: 'No se encontró la prenda' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error al eliminar prenda' }, { status: 500 });
  }
}
