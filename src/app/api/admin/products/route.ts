import { NextRequest, NextResponse } from 'next/server';
import {
  getStoreProducts,
  getStoreCategories,
  saveProduct,
  deleteProduct,
} from '@/lib/products-store';
import { Product } from '@/types';
import { sanitizeString, sanitizeUrl } from '@/lib/security/sanitize';
import { isAdminRequest } from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1000&auto=format&fit=crop&q=80';

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const [products, categories] = await Promise.all([
    getStoreProducts(),
    getStoreCategories(),
  ]);
  return NextResponse.json({ products, categories });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { product } = body as { product: Product };

    if (!product || !product.name || !product.price || !product.category) {
      return NextResponse.json(
        { error: 'Faltan campos obligatorios de la prenda.' },
        { status: 400 }
      );
    }

    const categories = await getStoreCategories();
    const categoryId = sanitizeString(product.category, 50);
    const matchedCat = categories.find((c) => c.id === categoryId);

    const cleanImages = Array.isArray(product.images)
      ? product.images.map((img) => sanitizeUrl(img, 600)).filter(Boolean)
      : [];

    const cleanColors = Array.isArray(product.colors)
      ? product.colors
          .map((c) => ({
            name: sanitizeString(c?.name, 40),
            hex: /^#[0-9A-Fa-f]{3,6}$/.test(c?.hex || '') ? c.hex : '#000000',
          }))
          .filter((c) => c.name.length > 0)
      : [];

    const parsedOriginal = product.originalPrice
      ? Math.max(0, Math.round(Number(product.originalPrice)))
      : undefined;
    const parsedPrice = Math.max(100, Math.round(Number(product.price) || 0));

    const sanitizedProduct: Product = {
      id: sanitizeString(product.id, 80) || `hachiko-${Date.now()}`,
      name: sanitizeString(product.name, 100),
      slug: sanitizeString(
        product.slug ||
          product.name
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, ''),
        100
      ),
      price: parsedPrice,
      originalPrice: parsedOriginal && parsedOriginal > parsedPrice ? parsedOriginal : undefined,
      category: categoryId,
      categoryLabel: sanitizeString(
        matchedCat?.label || product.categoryLabel || categoryId,
        60
      ),
      images: cleanImages.length > 0 ? cleanImages : [FALLBACK_IMAGE],
      sizes:
        Array.isArray(product.sizes) && product.sizes.length > 0
          ? product.sizes.map((s) => sanitizeString(s, 10)).filter(Boolean)
          : ['S', 'M', 'L'],
      colors:
        cleanColors.length > 0
          ? cleanColors
          : [{ name: 'Negro', hex: '#000000' }],
      description: sanitizeString(product.description || '', 1200),
      details: Array.isArray(product.details)
        ? product.details.map((d) => sanitizeString(d, 200)).filter(Boolean)
        : [],
      careInstructions: Array.isArray(product.careInstructions)
        ? product.careInstructions.map((c) => sanitizeString(c, 200)).filter(Boolean)
        : ['Lavar con agua fría', 'Secar a la sombra'],
      isNewArrival: Boolean(product.isNewArrival),
      isBestSeller: Boolean(product.isBestSeller),
      inStock: product.inStock !== false,
      rating: Number(product.rating) || 5.0,
      reviewsCount: Number(product.reviewsCount) || 0,
      madeIn: sanitizeString(product.madeIn || 'Hecho en Chile', 60),
    };

    const saved = await saveProduct(sanitizedProduct);
    return NextResponse.json({ success: true, product: saved });
  } catch (err: any) {
    console.error('Error saving product:', err);
    return NextResponse.json(
      { error: err.message || 'Error al guardar la prenda' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = sanitizeString(searchParams.get('id'), 80);

    if (!id) {
      return NextResponse.json({ error: 'ID de prenda requerido' }, { status: 400 });
    }

    const deleted = await deleteProduct(id);
    if (!deleted) {
      return NextResponse.json({ error: 'No se encontró la prenda' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Error al eliminar prenda' },
      { status: 500 }
    );
  }
}
