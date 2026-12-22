import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { isAdminRequest } from '@/lib/security/auth';
import { rateLimit } from '@/lib/security/rateLimit';

export const dynamic = 'force-dynamic';

const VIDEO_BUCKET = 'instagram-videos';
const MAX_VIDEO_BYTES = 45 * 1024 * 1024; // 45 MB

const MIME_TO_EXT: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

/**
 * Generates a short-lived Supabase Storage signed upload URL so the admin panel
 * can upload Reel MP4/MOV/WebM clips directly from the browser (bypassing the 4.5MB serverless payload limit).
 */
export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const limiter = rateLimit(req, 20, 60000);
  if (!limiter.success) {
    return NextResponse.json({ error: 'Demasiadas solicitudes.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const contentType = String(body?.contentType || 'video/mp4').toLowerCase().split(';')[0].trim();
    const fileSize = Number(body?.fileSize || 0);

    const ext = MIME_TO_EXT[contentType];
    if (!ext) {
      return NextResponse.json(
        { error: 'Formato de video no soportado. Usa MP4, MOV o WebM.' },
        { status: 400 }
      );
    }

    if (fileSize <= 0 || fileSize > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { error: 'El video debe pesar menos de 45 MB.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return NextResponse.json(
        { error: 'Almacenamiento Supabase no configurado.' },
        { status: 500 }
      );
    }

    // Ensure public video bucket exists
    const { data: buckets } = await supabase.storage.listBuckets();
    const hasBucket = Array.isArray(buckets) && buckets.some((b) => b.name === VIDEO_BUCKET);
    if (!hasBucket) {
      const { error: createErr } = await supabase.storage.createBucket(VIDEO_BUCKET, {
        public: true,
        fileSizeLimit: 48 * 1024 * 1024,
        allowedMimeTypes: Object.keys(MIME_TO_EXT),
      });
      if (createErr && !/already exists/i.test(createErr.message)) {
        console.error('Supabase video bucket create error:', createErr.message);
        return NextResponse.json(
          { error: 'No se pudo inicializar el almacenamiento de videos.' },
          { status: 500 }
        );
      }
    }

    const filePath = `reels/reel_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
    const { data: signed, error: signErr } = await supabase.storage
      .from(VIDEO_BUCKET)
      .createSignedUploadUrl(filePath);

    if (signErr || !signed?.signedUrl) {
      console.error('Supabase createSignedUploadUrl error:', signErr?.message);
      return NextResponse.json(
        { error: 'No se pudo autorizar la subida del video.' },
        { status: 500 }
      );
    }

    const { data: pubData } = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(filePath);

    return NextResponse.json({
      signedUrl: signed.signedUrl,
      token: signed.token,
      path: filePath,
      publicUrl: pubData.publicUrl,
      contentType,
    });
  } catch (err: any) {
    console.error('Error creating signed video upload:', err);
    return NextResponse.json(
      { error: err?.message || 'Error preparando la subida del video.' },
      { status: 500 }
    );
  }
}
