import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '@/lib/security/rateLimit';
import { sanitizeEmail, sanitizeString } from '@/lib/security/sanitize';
import { saveSubscriber } from '@/lib/subscribers-store';
import {
  sendWelcomeDiscountEmail,
  sendNewsletterWelcomeEmail,
  sendOwnerNewSubscriberNotification,
} from '@/lib/mailer';
import { Subscriber } from '@/types';

export const dynamic = 'force-dynamic';

const WELCOME_CODE = 'HACHIKO10';

export async function POST(req: NextRequest) {
  const limiter = rateLimit(req, 5, 60000);
  if (!limiter.success) {
    return NextResponse.json(
      { error: 'Demasiados intentos. Intenta nuevamente en unos segundos.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();

    // Honeypot anti-bot field (hidden fields filled by automated bots)
    if (body?.website || body?.company) {
      return NextResponse.json({
        success: true,
        stored: false,
        emailSent: false,
        code: WELCOME_CODE,
        message: `Activamos tu código ${WELCOME_CODE} en tu bolsa.`,
      });
    }

    const email = sanitizeEmail(body.email);

    let cleanPhone: string | undefined;
    if (typeof body.phone === 'string' && body.phone.trim()) {
      const digits = body.phone.replace(/[^0-9+]/g, '').slice(0, 16);
      if (digits.length >= 8) {
        cleanPhone = digits;
      }
    }

    const source =
      body.source === 'footer_newsletter' ? 'footer_newsletter' : 'welcome_popup';

    const subscriber: Subscriber = {
      id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      email,
      phone: cleanPhone,
      source,
      createdAt: new Date().toISOString(),
    };

    const { stored, alreadySubscribed } = await saveSubscriber(subscriber);

    // Do NOT re-send emails if this address is already subscribed (prevents email bombing)
    if (alreadySubscribed) {
      return NextResponse.json({
        success: true,
        stored,
        emailSent: false,
        code: WELCOME_CODE,
        message:
          source === 'welcome_popup'
            ? `Tu correo ya estaba registrado. Activamos el código ${WELCOME_CODE} en tu bolsa.`
            : `Tu correo ${email} ya está inscrito en nuestras novedades.`,
      });
    }

    const [customerEmailResult, ownerNotifyResult] = await Promise.all([
      source === 'welcome_popup'
        ? sendWelcomeDiscountEmail(email, WELCOME_CODE)
        : sendNewsletterWelcomeEmail(email, WELCOME_CODE),
      sendOwnerNewSubscriberNotification(subscriber),
    ]);

    if (!customerEmailResult.ok && customerEmailResult.error) {
      console.warn('Email delivery notice (customer):', customerEmailResult.error);
    }
    if (!ownerNotifyResult.ok && ownerNotifyResult.error) {
      console.warn('Email delivery notice (owner):', ownerNotifyResult.error);
    }

    const emailSent = customerEmailResult.ok;

    const message =
      source === 'welcome_popup'
        ? emailSent
          ? `Enviamos tu código ${WELCOME_CODE} a ${email} y además lo activamos en tu bolsa.`
          : `Activamos tu código ${WELCOME_CODE} directamente en tu bolsa. Cópialo o guárdalo aquí para no perderlo.`
        : emailSent
        ? `¡Listo! Te enviamos la confirmación a ${email}.`
        : `¡Gracias! Quedaste inscrita con ${email}.`;

    return NextResponse.json({
      success: true,
      stored,
      emailSent,
      provider: customerEmailResult.provider,
      code: WELCOME_CODE,
      message,
    });
  } catch (err: any) {
    const msg = sanitizeString(err?.message || 'Correo inválido.', 160);
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
