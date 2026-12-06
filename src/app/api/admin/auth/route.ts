import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  isAdminRequest,
  verifyAdminPassword,
} from '@/lib/security/auth';
import { rateLimit } from '@/lib/security/rateLimit';

export async function GET(req: NextRequest) {
  return NextResponse.json({ authenticated: isAdminRequest(req) });
}

export async function POST(req: NextRequest) {
  // Brute-force protection: max 8 attempts per 10 minutes per IP
  const limiter = rateLimit(req, 8, 600000);
  if (!limiter.success) {
    return NextResponse.json(
      { error: 'Demasiados intentos fallidos. Espera unos minutos.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!password || !verifyAdminPassword(password)) {
      return NextResponse.json({ error: 'Contraseña incorrecta.' }, { status: 401 });
    }

    const token = createAdminSessionToken();
    const res = NextResponse.json({ success: true, authenticated: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida.' }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true, authenticated: false });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
