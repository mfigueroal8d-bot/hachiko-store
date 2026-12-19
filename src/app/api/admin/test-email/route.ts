import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/security/auth';
import { sanitizeEmail } from '@/lib/security/sanitize';
import { sendTestEmail, getEmailConfigStatus } from '@/lib/mailer';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const to = sanitizeEmail(body.email || 'contactohachiko@gmail.com');
    const result = await sendTestEmail(to);
    const config = getEmailConfigStatus();

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          provider: result.provider,
          error: result.error || 'No se pudo enviar el correo de prueba.',
          config,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      provider: result.provider,
      message: `Correo de prueba enviado correctamente a ${to} vía ${result.provider.toUpperCase()}.`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Error enviando correo de prueba.' },
      { status: 400 }
    );
  }
}
