import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getSupabaseAdmin } from '@/lib/supabase';
import { rateLimit } from '@/lib/security/rateLimit';

const BUCKET_NAME = 'product-images';

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

/**
 * Public, strictly rate-limited & magic-byte-validated photo upload for customer product reviews.
 */
export async function POST(req: NextRequest) {
  const limiter = rateLimit(req, 5, 5 * 60 * 1000);
  if (!limiter.success) {
    return NextResponse.json(
      { error: 'Demasiadas subidas seguidas. Espera unos minutos antes de subir otra foto.' },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No se seleccionó ninguna imagen.' }, { status: 400 });
    }

    const ext = MIME_TO_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: 'Formato no permitido. Sube una foto JPG, PNG o WEBP.' },
        { status: 400 }
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'La foto supera el límite de 5 MB.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    if (!hasValidImageMagicBytes(buffer, file.type)) {
      return NextResponse.json(
        { error: 'El archivo no corresponde a una imagen válida.' },
        { status: 400 }
      );
    }

    const filename = `rev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
    const supabase = getSupabaseAdmin();

    if (!supabase) {
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'reviews');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadsDir, filename), buffer);
      return NextResponse.json({ success: true, url: `/uploads/reviews/${filename}` });
    }

    const filePath = `reviews/${filename}`;
    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error('Supabase review photo upload error:', uploadError.message);
      return NextResponse.json(
        { error: 'No pudimos subir tu foto en este momento.' },
        { status: 500 }
      );
    }

    const { data: urlData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
    return NextResponse.json({ success: true, url: urlData.publicUrl });
  } catch (err: any) {
    console.error('Error uploading customer review photo:', err);
    return NextResponse.json(
      { error: err?.message || 'Error al procesar la foto.' },
      { status: 500 }
    );
  }
}
