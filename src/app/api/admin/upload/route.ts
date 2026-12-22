import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { getSupabaseAdmin } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/security/auth';

const BUCKET_NAME = 'product-images';

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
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
  if (mimeType === 'image/gif') {
    return buffer.subarray(0, 3).toString('ascii') === 'GIF';
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json(
        { error: 'No se ha subido ningún archivo' },
        { status: 400 }
      );
    }

    const ext = MIME_TO_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: 'Formato no soportado. Sube una imagen JPG, PNG, WEBP o GIF.' },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'La imagen excede el límite de 10MB.' },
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

    const rawFolder = String(formData.get('folder') || 'products').toLowerCase();
    const folderConfig: Record<string, { dir: string; prefix: string }> = {
      founder: { dir: 'brand/founder', prefix: 'fundadora' },
      hero: { dir: 'brand/hero', prefix: 'portada' },
      'hero-mobile': { dir: 'brand/hero-mobile', prefix: 'portada_movil' },
      instagram: { dir: 'brand/instagram', prefix: 'instagram' },
      products: { dir: 'products', prefix: 'prenda' },
    };
    const targetFolder = folderConfig[rawFolder] || folderConfig.products;
    const filename = `${targetFolder.prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
    const supabase = getSupabaseAdmin();

    // Local fallback when Supabase isn't configured yet
    if (!supabase) {
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads', targetFolder.dir);
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadsDir, filename), buffer);
      return NextResponse.json({ success: true, url: `/uploads/${targetFolder.dir}/${filename}` });
    }

    const filePath = `${targetFolder.dir}/${filename}`;

    // Try upload; if bucket doesn't exist yet, create it automatically
    let { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError && /bucket.*not found/i.test(uploadError.message)) {
      await supabase.storage.createBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: 5 * 1024 * 1024,
        allowedMimeTypes: Object.keys(MIME_TO_EXT),
      });

      const retry = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, buffer, {
          contentType: file.type,
          upsert: false,
        });
      uploadError = retry.error;
    }

    if (uploadError) {
      console.error('Supabase Storage upload error:', uploadError.message);
      return NextResponse.json(
        { error: 'Error al subir la imagen al almacenamiento.' },
        { status: 500 }
      );
    }

    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    return NextResponse.json({ success: true, url: urlData.publicUrl });
  } catch (error: any) {
    console.error('Error uploading image:', error);
    return NextResponse.json(
      { error: error.message || 'Error al procesar la imagen' },
      { status: 500 }
    );
  }
}
