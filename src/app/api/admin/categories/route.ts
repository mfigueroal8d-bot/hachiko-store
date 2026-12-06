import { NextRequest, NextResponse } from 'next/server';
import {
  getStoreCategories,
  saveCategory,
  deleteCategory,
  getStoreProducts,
} from '@/lib/products-store';
import { sanitizeString } from '@/lib/security/sanitize';
import { isAdminRequest } from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const categories = await getStoreCategories();
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, label } = body;

    if (!label) {
      return NextResponse.json({ error: 'Nombre de categoría requerido' }, { status: 400 });
    }

    const cleanLabel = sanitizeString(label, 60);
    const cleanId =
      sanitizeString(id, 50) ||
      cleanLabel
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

    if (!cleanId) {
      return NextResponse.json({ error: 'ID de categoría inválido' }, { status: 400 });
    }

    const saved = await saveCategory({ id: cleanId, label: cleanLabel });
    return NextResponse.json({ success: true, category: saved });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Error guardando categoría' },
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
    const id = sanitizeString(searchParams.get('id'), 50);

    if (!id || id === 'todos') {
      return NextResponse.json(
        { error: 'No se puede eliminar esta categoría' },
        { status: 400 }
      );
    }

    // Prevent deleting a category that still has products assigned
    const products = await getStoreProducts();
    const assignedCount = products.filter((p) => p.category === id).length;
    if (assignedCount > 0) {
      return NextResponse.json(
        {
          error: `Esta categoría tiene ${assignedCount} prenda(s) asociada(s). Muévelas a otra categoría antes de eliminarla.`,
        },
        { status: 400 }
      );
    }

    const deleted = await deleteCategory(id);
    if (!deleted) {
      return NextResponse.json(
        { error: 'No se puede eliminar esta categoría' },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Error eliminando categoría' },
      { status: 500 }
    );
  }
}
