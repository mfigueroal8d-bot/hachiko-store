import { NextRequest, NextResponse } from 'next/server';
import { getStoreCategories, saveCategory, deleteCategory } from '@/lib/products-store';
import { sanitizeString } from '@/lib/security/sanitize';

export async function GET() {
  const categories = getStoreCategories();
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, label } = body;

    if (!label) {
      return NextResponse.json({ error: 'Nombre de categoría requerido' }, { status: 400 });
    }

    const cleanLabel = sanitizeString(label, 60);
    const cleanId = sanitizeString(id || cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-'), 50);

    const saved = saveCategory({ id: cleanId, label: cleanLabel });
    return NextResponse.json({ success: true, category: saved });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error guardando categoría' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID de categoría requerido' }, { status: 400 });
    }

    const deleted = deleteCategory(id);
    if (!deleted) {
      return NextResponse.json({ error: 'No se puede eliminar esta categoría' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error eliminando categoría' }, { status: 500 });
  }
}
