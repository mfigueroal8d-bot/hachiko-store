import tls from 'tls';
import { Order, OrderStatus, Subscriber } from '@/types';
import { formatCLP } from './formatters';
import { generateOrderReceiptPdf } from './receipt-pdf';

export type EmailProvider = 'resend' | 'brevo' | 'smtp' | 'none';

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

export interface EmailSendResult {
  ok: boolean;
  provider: EmailProvider;
  error?: string;
}

export interface EmailConfigStatus {
  configured: boolean;
  provider: EmailProvider;
  fromAddress: string;
  ownerEmail: string;
}

const DEFAULT_STORE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.tiendahachiko.cl';
const DEFAULT_OWNER_EMAIL = process.env.STORE_NOTIFICATION_EMAIL || 'contactohachiko@gmail.com';

export function getEmailConfigStatus(): EmailConfigStatus {
  if (process.env.RESEND_API_KEY) {
    return {
      configured: true,
      provider: 'resend',
      fromAddress: process.env.RESEND_FROM_EMAIL || 'HACHIKO <onboarding@resend.dev>',
      ownerEmail: DEFAULT_OWNER_EMAIL,
    };
  }
  if (process.env.BREVO_API_KEY) {
    return {
      configured: true,
      provider: 'brevo',
      fromAddress: process.env.BREVO_FROM_EMAIL || DEFAULT_OWNER_EMAIL,
      ownerEmail: DEFAULT_OWNER_EMAIL,
    };
  }
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    return {
      configured: true,
      provider: 'smtp',
      fromAddress: process.env.SMTP_FROM || `HACHIKO <${process.env.SMTP_USER}>`,
      ownerEmail: DEFAULT_OWNER_EMAIL,
    };
  }
  return {
    configured: false,
    provider: 'none',
    fromAddress: DEFAULT_OWNER_EMAIL,
    ownerEmail: DEFAULT_OWNER_EMAIL,
  };
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderCrlf(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function encodeMimeWord(text: string): string {
  return `=?UTF-8?B?${Buffer.from(stripHeaderCrlf(text), 'utf8').toString('base64')}?=`;
}

function wrapBase64(b64: string): string {
  return b64.replace(/.{1,76}/g, '$&\r\n').trimEnd();
}

function extractAddress(fromHeader: string): string {
  const match = fromHeader.match(/<([^>]+)>/);
  return (match ? match[1] : fromHeader).trim();
}

async function sendViaSmtps(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}): Promise<EmailSendResult> {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  const fromHeader = process.env.SMTP_FROM || `HACHIKO <${user}>`;
  const envelopeFrom = extractAddress(fromHeader);

  return new Promise((resolve) => {
    const socket = tls.connect({
      host,
      port,
      servername: host,
      timeout: 12000,
    });

    let buffer = '';
    let settled = false;
    let waitResolve: ((line: { code: number; text: string }) => void) | null = null;
    let waitReject: ((err: Error) => void) | null = null;

    const finish = (result: EmailSendResult) => {
      if (settled) return;
      settled = true;
      try {
        socket.end();
        socket.destroy();
      } catch {
        // ignore
      }
      resolve(result);
    };

    const readResponse = (): Promise<{ code: number; text: string }> =>
      new Promise((res, rej) => {
        waitResolve = res;
        waitReject = rej;
        flushBuffer();
      });

    const flushBuffer = () => {
      if (!waitResolve) return;
      const lines = buffer.split('\r\n');
      for (let i = 0; i < lines.length - 1; i++) {
        const line = lines[i];
        if (/^\d{3} /.test(line)) {
          const code = parseInt(line.slice(0, 3), 10);
          const fullText = lines.slice(0, i + 1).join('\n');
          buffer = lines.slice(i + 1).join('\r\n');
          const r = waitResolve;
          waitResolve = null;
          waitReject = null;
          r({ code, text: fullText });
          return;
        }
      }
    };

    socket.setEncoding('utf8');
    socket.on('data', (chunk: string) => {
      buffer += chunk;
      flushBuffer();
    });
    socket.on('timeout', () => {
      const err = new Error('Tiempo de espera agotado conectando con el servidor SMTP.');
      if (waitReject) waitReject(err);
      finish({ ok: false, provider: 'smtp', error: err.message });
    });
    socket.on('error', (err) => {
      if (waitReject) waitReject(err);
      finish({ ok: false, provider: 'smtp', error: err.message });
    });

    const sendCmd = async (cmd: string, expectedCodes: number[]) => {
      socket.write(`${cmd}\r\n`);
      const resp = await readResponse();
      if (!expectedCodes.includes(resp.code)) {
        throw new Error(`SMTP error (${resp.code}): ${resp.text}`);
      }
      return resp;
    };

    socket.on('secureConnect', async () => {
      try {
        const greeting = await readResponse();
        if (greeting.code !== 220) {
          throw new Error(`SMTP greeting inválido: ${greeting.text}`);
        }
        await sendCmd('EHLO tiendahachiko.cl', [250]);
        await sendCmd('AUTH LOGIN', [334]);
        await sendCmd(Buffer.from(user, 'utf8').toString('base64'), [334]);
        await sendCmd(Buffer.from(pass, 'utf8').toString('base64'), [235]);
        const safeTo = stripHeaderCrlf(opts.to);
        const safeFrom = stripHeaderCrlf(fromHeader);
        const safeEnvelopeFrom = stripHeaderCrlf(envelopeFrom);
        const safeReplyTo = opts.replyTo ? stripHeaderCrlf(opts.replyTo) : '';

        await sendCmd(`MAIL FROM:<${safeEnvelopeFrom}>`, [250]);
        await sendCmd(`RCPT TO:<${safeTo}>`, [250, 251]);
        await sendCmd('DATA', [354]);

        const hasAttachments = Array.isArray(opts.attachments) && opts.attachments.length > 0;
        const boundary = `hachiko_mix_${Date.now()}_${Math.random().toString(36).slice(2)}`;

        const headers = [
          `From: ${safeFrom}`,
          `To: <${safeTo}>`,
          safeReplyTo ? `Reply-To: ${safeReplyTo}` : '',
          `Subject: ${encodeMimeWord(opts.subject)}`,
          `Date: ${new Date().toUTCString()}`,
          `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@tiendahachiko.cl>`,
          'MIME-Version: 1.0',
          hasAttachments
            ? `Content-Type: multipart/mixed; boundary="${boundary}"`
            : 'Content-Type: text/html; charset=UTF-8',
          hasAttachments ? '' : 'Content-Transfer-Encoding: base64',
        ]
          .filter(Boolean)
          .join('\r\n');

        const encodedHtml = wrapBase64(Buffer.from(opts.html, 'utf8').toString('base64'));
        if (!hasAttachments) {
          socket.write(`${headers}\r\n\r\n${encodedHtml}\r\n.\r\n`);
        } else {
          const parts: string[] = [
            `--${boundary}\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${encodedHtml}`,
          ];
          for (const att of opts.attachments!) {
            const safeFilename = stripHeaderCrlf(att.filename).replace(/"/g, '');
            const ctype = att.contentType || 'application/pdf';
            const b64 = wrapBase64(att.content.toString('base64'));
            parts.push(
              `--${boundary}\r\nContent-Type: ${ctype}; name="${safeFilename}"\r\nContent-Disposition: attachment; filename="${safeFilename}"\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64}`
            );
          }
          socket.write(`${headers}\r\n\r\n${parts.join('\r\n')}\r\n--${boundary}--\r\n.\r\n`);
        }

        const dataResp = await readResponse();
        if (dataResp.code !== 250) {
          throw new Error(`SMTP DATA rechazado (${dataResp.code}): ${dataResp.text}`);
        }

        try {
          socket.write('QUIT\r\n');
        } catch {
          // ignore
        }
        finish({ ok: true, provider: 'smtp' });
      } catch (err: any) {
        finish({
          ok: false,
          provider: 'smtp',
          error: err?.message || 'Error enviando correo vía SMTP',
        });
      }
    });
  });
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendViaResend(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY || '';
  const from = process.env.RESEND_FROM_EMAIL || 'HACHIKO <onboarding@resend.dev>';
  const maxAttempts = 3;

  const resendAttachments =
    opts.attachments && opts.attachments.length > 0
      ? opts.attachments.map((att) => ({
          filename: att.filename,
          content: att.content.toString('base64'),
        }))
      : undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [opts.to],
          reply_to: opts.replyTo || DEFAULT_OWNER_EMAIL,
          subject: opts.subject,
          html: opts.html,
          ...(resendAttachments ? { attachments: resendAttachments } : {}),
        }),
      });

      if (res.ok) {
        return { ok: true, provider: 'resend' };
      }

      const errBody = await res.text();
      const retryable = res.status === 429 || res.status >= 500;
      if (retryable && attempt < maxAttempts) {
        await sleep(attempt * 700);
        continue;
      }
      return { ok: false, provider: 'resend', error: `Resend (${res.status}): ${errBody}` };
    } catch (err: any) {
      if (attempt < maxAttempts) {
        await sleep(attempt * 700);
        continue;
      }
      return { ok: false, provider: 'resend', error: err?.message || 'Error de red con Resend' };
    }
  }

  return { ok: false, provider: 'resend', error: 'No se pudo enviar el correo vía Resend.' };
}

async function sendViaBrevo(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}): Promise<EmailSendResult> {
  const apiKey = process.env.BREVO_API_KEY || '';
  const fromEmail = process.env.BREVO_FROM_EMAIL || DEFAULT_OWNER_EMAIL;
  const brevoAttachments =
    opts.attachments && opts.attachments.length > 0
      ? opts.attachments.map((att) => ({
          name: att.filename,
          content: att.content.toString('base64'),
        }))
      : undefined;

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'HACHIKO — By Daniela Durán', email: fromEmail },
        to: [{ email: opts.to }],
        replyTo: { email: opts.replyTo || DEFAULT_OWNER_EMAIL },
        subject: opts.subject,
        htmlContent: opts.html,
        ...(brevoAttachments ? { attachment: brevoAttachments } : {}),
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      return { ok: false, provider: 'brevo', error: `Brevo (${res.status}): ${errBody}` };
    }
    return { ok: true, provider: 'brevo' };
  } catch (err: any) {
    return { ok: false, provider: 'brevo', error: err?.message || 'Error de red con Brevo' };
  }
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}): Promise<EmailSendResult> {
  const status = getEmailConfigStatus();
  if (!status.configured) {
    return {
      ok: false,
      provider: 'none',
      error: 'No hay proveedor de correo configurado en Vercel (SMTP_USER/SMTP_PASS, RESEND_API_KEY o BREVO_API_KEY).',
    };
  }

  if (status.provider === 'resend') return sendViaResend(opts);
  if (status.provider === 'brevo') return sendViaBrevo(opts);
  return sendViaSmtps(opts);
}

// ---------- Brand design system for emails (matches tiendahachiko.cl) ----------
const STORE_BASE = DEFAULT_STORE_URL.replace(/\/+$/, '');
const SERIF = "'Cormorant Garamond',Georgia,'Times New Roman',serif";
const SANS = "'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const LOGO_WHITE_URL = `${STORE_BASE}/logo-white.png`;
const LOGO_ICON_WHITE_URL = `${STORE_BASE}/logo-icon-white.png`;
const LOGO_WORDMARK_WHITE_URL = `${STORE_BASE}/logo-wordmark-white.png`;

function absoluteImageUrl(src?: string): string {
  const s = String(src || '').trim();
  if (/^https:\/\//i.test(s)) return s;
  if (s.startsWith('/')) return `${STORE_BASE}${s}`;
  return '';
}

function emailButton(href: string, label: string, variant: 'primary' | 'outline' = 'primary'): string {
  const isPrimary = variant === 'primary';
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;">
      <tr>
        <td align="center" bgcolor="${isPrimary ? '#111111' : '#FFFFFF'}" style="background:${isPrimary ? '#111111' : '#FFFFFF'};border:1px solid #111111;">
          <a href="${escapeHtml(href)}" target="_blank" style="display:inline-block;padding:14px 32px;font-family:${SANS};font-size:11px;letter-spacing:0.22em;text-transform:uppercase;font-weight:500;color:${isPrimary ? '#FFFFFF' : '#111111'};text-decoration:none;">${label}</a>
        </td>
      </tr>
    </table>
  `;
}

function emailEyebrow(text: string): string {
  return `<p style="font-family:${SANS};font-size:10px;letter-spacing:0.28em;text-transform:uppercase;color:#B91C1C;margin:0 0 10px;text-align:center;font-weight:600;">${text}</p>`;
}

function emailTitle(text: string): string {
  return `<h1 style="font-family:${SERIF};font-weight:400;font-size:34px;line-height:1.12;margin:0 0 14px;text-align:center;color:#111111;">${text}</h1>`;
}

function wrapEditorialLayout(
  bodyHtml: string,
  options?: { preheader?: string; showSignature?: boolean }
): string {
  const preheader = options?.preheader || '';
  const showSignature = options?.showSignature !== false;

  const navLink = (href: string, label: string) =>
    `<a href="${STORE_BASE}${href}" target="_blank" style="color:rgba(255,255,255,0.78);text-decoration:none;font-family:${SANS};font-size:9px;letter-spacing:0.24em;text-transform:uppercase;">${label}</a>`;
  const footLink = (href: string, label: string) =>
    `<a href="${href}" target="_blank" style="color:#FFFFFF;text-decoration:none;">${label}</a>`;

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>HACHIKO — By Daniela Durán</title>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;padding:0;background:#F4F1EC;-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F4F1EC;">
    <tr>
      <td align="center" style="padding:28px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:580px;background:#FFFFFF;border:1px solid #E7E5E0;">
          <!-- Top Announcement Strip -->
          <tr>
            <td align="center" bgcolor="#0A0A0A" style="background:#0A0A0A;padding:9px 16px;font-family:${SANS};font-size:9px;letter-spacing:0.25em;text-transform:uppercase;color:rgba(255,255,255,0.72);border-bottom:1px solid rgba(255,255,255,0.08);">
              Envíos a todo Chile · Blue Express
            </td>
          </tr>
          <!-- Signature Black Editorial Brand Header (Dark-mode safe) -->
          <tr>
            <td align="center" bgcolor="#111111" style="background:#111111;padding:34px 24px 24px;">
              <a href="${STORE_BASE}" target="_blank" style="text-decoration:none;">
                <img src="${LOGO_ICON_WHITE_URL}" width="32" alt="H" style="display:block;width:32px;height:auto;border:0;margin:0 auto 14px;" />
                <img src="${LOGO_WHITE_URL}" width="188" alt="HACHIKO — By Daniela Durán" style="display:block;width:188px;max-width:65%;height:auto;border:0;margin:0 auto;" />
              </a>
            </td>
          </tr>
          <!-- Minimal Editorial Nav -->
          <tr>
            <td align="center" bgcolor="#111111" style="background:#111111;padding:12px 24px 16px;border-top:1px solid rgba(255,255,255,0.10);">
              ${navLink('/', 'Tienda')}&nbsp;&nbsp;&nbsp;<span style="color:rgba(255,255,255,0.28);">·</span>&nbsp;&nbsp;&nbsp;${navLink('/seguimiento', 'Seguimiento')}&nbsp;&nbsp;&nbsp;<span style="color:rgba(255,255,255,0.28);">·</span>&nbsp;&nbsp;&nbsp;${navLink('/ayuda', 'Ayuda')}
            </td>
          </tr>
          <!-- Main Editorial Body -->
          <tr>
            <td style="padding:40px 32px 32px;font-family:${SANS};color:#111111;background:#FFFFFF;">
              ${bodyHtml}
            </td>
          </tr>
          ${
            showSignature
              ? `<!-- Founder Signature -->
          <tr>
            <td align="center" style="padding:6px 32px 34px;background:#FFFFFF;">
              <div style="width:36px;height:1px;background:#D6D3CD;margin:0 auto 18px;"></div>
              <p style="font-family:${SERIF};font-style:italic;font-size:20px;color:#44403C;margin:0;">Con cariño, Daniela Durán</p>
              <p style="font-family:${SANS};font-size:9px;letter-spacing:0.26em;text-transform:uppercase;color:#A39F98;margin:6px 0 0;">Fundadora · Hachiko</p>
            </td>
          </tr>`
              : ''
          }
          <!-- Signature Black Editorial Footer -->
          <tr>
            <td align="center" bgcolor="#111111" style="background:#111111;padding:30px 24px 28px;">
              <img src="${LOGO_ICON_WHITE_URL}" width="26" alt="H" style="display:block;width:26px;height:auto;border:0;margin:0 auto 10px;" />
              <img src="${LOGO_WORDMARK_WHITE_URL}" width="116" alt="HACHIKO" style="display:block;width:116px;height:auto;border:0;margin:0 auto 18px;" />
              <p style="font-family:${SANS};font-size:11px;line-height:1.9;color:rgba(255,255,255,0.75);margin:0;">
                ${footLink('https://www.instagram.com/tiendahachiko.cl/', 'Instagram @tiendahachiko.cl')}&nbsp;&nbsp;·&nbsp;&nbsp;${footLink('https://wa.me/56976689003', 'WhatsApp +56 9 7668 9003')}<br/>
                ${footLink('mailto:contactohachiko@gmail.com', 'contactohachiko@gmail.com')}
              </p>
              <p style="font-family:${SANS};font-size:9px;letter-spacing:0.2em;text-transform:uppercase;color:rgba(255,255,255,0.45);margin:18px 0 0;">
                ${footLink(`${STORE_BASE}/envios-y-pagos`, 'Envíos y pagos')}&nbsp;&nbsp;·&nbsp;&nbsp;${footLink(`${STORE_BASE}/cambios-y-devoluciones`, 'Cambios y devoluciones')}&nbsp;&nbsp;·&nbsp;&nbsp;${footLink(`${STORE_BASE}/seguimiento`, 'Seguimiento')}
              </p>
              <p style="font-family:${SANS};font-size:10px;color:rgba(255,255,255,0.35);margin:16px 0 0;">© ${new Date().getFullYear()} HACHIKO — By Daniela Durán · Chile</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendWelcomeDiscountEmail(toEmail: string, code: string): Promise<EmailSendResult> {
  const safeCode = escapeHtml(code);
  return sendEmail({
    to: toEmail,
    subject: 'Bienvenida a HACHIKO — Tu 10% de descuento',
    html: wrapEditorialLayout(
      `
      ${emailEyebrow('Regalo de bienvenida')}
      ${emailTitle('Bienvenida a <em>Hachiko</em>')}
      <p style="font-family:${SANS};font-size:14px;line-height:1.8;color:#44403C;margin:0 0 28px;text-align:center;">
        Te regalamos un <strong style="color:#111111;">10% de descuento</strong> para tu primera prenda Hachiko. Ingrésalo al finalizar tu compra:
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px;">
        <tr>
          <td align="center" bgcolor="#FAF9F7" style="background:#FAF9F7;border:1px solid #111111;padding:22px 16px;">
            <p style="font-family:${SANS};font-size:9px;letter-spacing:0.26em;text-transform:uppercase;color:#75716B;margin:0 0 8px;">Tu código exclusivo</p>
            <p style="font-family:monospace;font-size:24px;letter-spacing:0.26em;font-weight:700;color:#111111;margin:0;">${safeCode}</p>
          </td>
        </tr>
      </table>
      ${emailButton(STORE_BASE, 'Explorar la tienda')}
    `,
      { preheader: `Usa el código ${code} y disfruta un 10% OFF en tu primera compra en Hachiko.` }
    ),
  });
}

export async function sendNewsletterWelcomeEmail(toEmail: string, code: string): Promise<EmailSendResult> {
  const safeCode = escapeHtml(code);
  return sendEmail({
    to: toEmail,
    subject: 'Novedades HACHIKO — Gracias por suscribirte',
    html: wrapEditorialLayout(
      `
      ${emailEyebrow('Comunidad Hachiko')}
      ${emailTitle('Ya eres parte de <em>Hachiko</em>')}
      <p style="font-family:${SANS};font-size:14px;line-height:1.8;color:#44403C;margin:0 0 18px;text-align:center;">
        Gracias por inscribirte en nuestras novedades. Serás la primera en enterarte de nuevos ingresos, cápsulas limitadas y lanzamientos especiales.
      </p>
      <p style="font-family:${SANS};font-size:13px;line-height:1.75;color:#57534E;margin:0 0 22px;text-align:center;">
        Si es tu primera compra, te dejamos este 10% de descuento:
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 28px;">
        <tr>
          <td align="center" bgcolor="#FAF9F7" style="background:#FAF9F7;border:1px solid #111111;padding:20px 16px;">
            <p style="font-family:${SANS};font-size:9px;letter-spacing:0.26em;text-transform:uppercase;color:#75716B;margin:0 0 8px;">Código primera compra</p>
            <p style="font-family:monospace;font-size:22px;letter-spacing:0.24em;font-weight:700;color:#111111;margin:0;">${safeCode}</p>
          </td>
        </tr>
      </table>
      ${emailButton(STORE_BASE, 'Ver colección')}
    `,
      { preheader: `Gracias por sumarte a Hachiko. Tienes 10% OFF con el código ${code}.` }
    ),
  });
}

export async function sendOwnerNewSubscriberNotification(subscriber: Subscriber): Promise<EmailSendResult> {
  const sourceLabel =
    subscriber.source === 'welcome_popup' ? 'Popup 10% OFF' : 'Novedades (Footer)';
  return sendEmail({
    to: DEFAULT_OWNER_EMAIL,
    subject: `Nueva suscriptora en HACHIKO (${sourceLabel})`,
    html: wrapEditorialLayout(
      `
      ${emailEyebrow('Aviso tienda')}
      ${emailTitle('Nueva suscriptora')}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FAF9F7;border:1px solid #E7E5E0;margin:12px 0 0;">
        <tr>
          <td style="padding:20px 22px;font-family:${SANS};font-size:13px;line-height:1.9;color:#44403C;">
            <strong style="color:#111111;">Correo:</strong> ${escapeHtml(subscriber.email)}<br/>
            <strong style="color:#111111;">Teléfono:</strong> ${escapeHtml(subscriber.phone || 'No informado')}<br/>
            <strong style="color:#111111;">Origen:</strong> ${escapeHtml(sourceLabel)}<br/>
            <strong style="color:#111111;">Fecha:</strong> ${escapeHtml(new Date(subscriber.createdAt).toLocaleString('es-CL'))}
          </td>
        </tr>
      </table>
    `,
      { preheader: `${subscriber.email} se suscribió desde ${sourceLabel}.`, showSignature: false }
    ),
  });
}

function renderEmailProgressBar(status: OrderStatus): string {
  if (status === 'rejected') return '';

  const stages: { key: OrderStatus; label: string; rank: number }[] = [
    { key: 'approved', label: 'Pago confirmado', rank: 1 },
    { key: 'in_process', label: 'En preparación', rank: 2 },
    { key: 'ready_to_ship', label: 'Listo para envío', rank: 3 },
    { key: 'shipped', label: 'Enviado', rank: 4 },
    {
      key: status === 'ready_for_pickup' ? 'ready_for_pickup' : 'out_for_delivery',
      label: status === 'ready_for_pickup' ? 'Listo para retiro' : 'En reparto',
      rank: 5,
    },
    { key: 'delivered', label: 'Entregado', rank: 6 },
  ];

  const rankMap: Record<OrderStatus, number> = {
    pending: 0,
    approved: 1,
    in_process: 2,
    ready_to_ship: 3,
    shipped: 4,
    out_for_delivery: 5,
    ready_for_pickup: 5,
    delivered: 6,
    rejected: -1,
  };
  const currentRank = rankMap[status] ?? 0;
  const pct = Math.max(8, Math.round((currentRank / 6) * 100));

  const rows = stages
    .map((s) => {
      const done = currentRank >= s.rank;
      const isCurrent = currentRank === s.rank;
      return `
        <tr>
          <td style="padding:6px 0;font-family:${SANS};font-size:12px;color:${done ? '#111111' : '#A39F98'};font-weight:${
        isCurrent ? '600' : done ? '500' : '400'
      };">
            <span style="display:inline-block;width:18px;text-align:center;margin-right:8px;color:${
              isCurrent ? '#B91C1C' : done ? '#111111' : '#D6D3CD'
            };font-weight:700;">${done ? '✓' : '○'}</span>${s.label}${
        isCurrent
          ? ` <span style="font-size:9px;text-transform:uppercase;letter-spacing:0.16em;background:#111111;color:#FFFFFF;padding:2px 7px;margin-left:8px;">Actual</span>`
          : ''
      }
          </td>
        </tr>
      `;
    })
    .join('');

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FAF9F7;border:1px solid #E7E5E0;margin:24px 0;">
      <tr>
        <td style="padding:20px 22px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 10px;">
            <tr>
              <td style="font-family:${SANS};font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:#75716B;">Progreso del pedido</td>
              <td align="right" style="font-family:${SANS};font-size:10px;letter-spacing:0.14em;font-weight:600;color:#111111;">${pct}%</td>
            </tr>
          </table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#E7E5E0;height:3px;margin:0 0 14px;">
            <tr>
              <td width="${pct}%" bgcolor="#111111" style="background:#111111;height:3px;font-size:0;line-height:0;">&nbsp;</td>
              <td style="height:3px;font-size:0;line-height:0;">&nbsp;</td>
            </tr>
          </table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            ${rows}
          </table>
        </td>
      </tr>
    </table>
  `;
}

function renderOrderItemsTable(order: Order, includeTotals = true): string {
  const itemsHtml = order.items
    .map((item) => {
      const thumbUrl = absoluteImageUrl(item.product?.images?.[0]);
      const thumbCell = thumbUrl
        ? `<td width="58" valign="top" style="padding:12px 14px 12px 0;border-bottom:1px solid #F4F3F0;">
            <img src="${escapeHtml(thumbUrl)}" width="52" height="66" alt="${escapeHtml(item.product.name)}" style="display:block;width:52px;height:66px;object-fit:cover;border:1px solid #E7E5E0;background:#FAF9F7;" />
          </td>`
        : '';

      return `
        <tr>
          ${thumbCell}
          <td valign="middle" style="padding:12px 8px 12px 0;border-bottom:1px solid #F4F3F0;font-family:${SANS};">
            <p style="margin:0 0 4px;font-size:13px;font-weight:600;color:#111111;">${escapeHtml(item.product.name)}</p>
            <p style="margin:0;font-size:11px;color:#75716B;letter-spacing:0.04em;">
              Talla ${escapeHtml(item.selectedSize)} · ${escapeHtml(item.selectedColor?.name || 'Único')} · Cant. ${escapeHtml(item.quantity)}
            </p>
          </td>
          <td valign="middle" align="right" style="padding:12px 0;border-bottom:1px solid #F4F3F0;font-family:${SANS};font-size:13px;font-weight:500;color:#111111;white-space:nowrap;">
            ${escapeHtml(formatCLP(item.price * item.quantity))}
          </td>
        </tr>
      `;
    })
    .join('');

  const shippingLabel =
    order.shippingMode === 'pickup_concepcion'
      ? 'Retiro Espacio Huellas Concepción'
      : order.shippingMode === 'delivery_arauco'
      ? 'Delivery Arauco (fines de semana)'
      : 'Envío Blue Express';

  const shippingValueHtml =
    order.shippingMode === 'por_pagar'
      ? '<strong>Por pagar en destino</strong>'
      : order.shippingMode === 'pickup_concepcion' ||
        order.shippingMode === 'delivery_arauco' ||
        order.shippingCost === 0
      ? '<strong>Gratis</strong>'
      : escapeHtml(formatCLP(order.shippingCost));

  const totalsHtml = includeTotals
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px;">
        <tr>
          <td style="padding:6px 0;font-family:${SANS};font-size:12px;color:#75716B;">${shippingLabel}</td>
          <td align="right" style="padding:6px 0;font-family:${SANS};font-size:12px;color:#111111;">${shippingValueHtml}</td>
        </tr>
        ${
          order.discount > 0
            ? `<tr>
                <td style="padding:6px 0;font-family:${SANS};font-size:12px;color:#75716B;">Descuento aplicado</td>
                <td align="right" style="padding:6px 0;font-family:${SANS};font-size:12px;color:#B91C1C;">-${escapeHtml(formatCLP(order.discount))}</td>
              </tr>`
            : ''
        }
        <tr>
          <td style="padding:14px 0 0;border-top:1px solid #111111;font-family:${SERIF};font-size:19px;font-weight:500;color:#111111;">Total pagado</td>
          <td align="right" style="padding:14px 0 0;border-top:1px solid #111111;font-family:${SANS};font-size:15px;font-weight:700;color:#111111;">${escapeHtml(formatCLP(order.total))}</td>
        </tr>
      </table>
    `
    : '';

  return `
    <div style="margin:24px 0;">
      <p style="font-family:${SANS};font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:#75716B;margin:0 0 8px;border-bottom:1px solid #E7E5E0;padding-bottom:8px;">
        Resumen de prendas
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${itemsHtml}
      </table>
      ${totalsHtml}
    </div>
  `;
}

export async function sendOrderConfirmationEmails(order: Order): Promise<{
  customerResult: EmailSendResult;
  ownerResult: EmailSendResult;
}> {
  const summaryBlock = renderOrderItemsTable(order, true);
  const trackPageUrl = `${STORE_BASE}/seguimiento?orden=${encodeURIComponent(order.orderNumber)}`;
  const adminUrl = `${STORE_BASE}/admin`;
  const safeOrderNum = escapeHtml(order.orderNumber);

  // Generate editorial Hachiko PDF receipt (best-effort so email never blocks if PDF fails)
  let receiptAttachments: EmailAttachment[] | undefined;
  try {
    const pdfBuffer = await generateOrderReceiptPdf(order);
    const safeFileOrder = order.orderNumber.replace(/[^A-Za-z0-9_-]/g, '');
    receiptAttachments = [
      {
        filename: `Boleta-${safeFileOrder || 'HACHIKO'}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf',
      },
    ];
  } catch (pdfErr) {
    console.error('Error generating receipt PDF attachment:', pdfErr);
  }

  const customerResult = await sendEmail({
    to: order.customer.email,
    subject: `Pago confirmado · Pedido ${order.orderNumber} — HACHIKO`,
    attachments: receiptAttachments,
    html: wrapEditorialLayout(
      `
      ${emailEyebrow(`Pedido ${safeOrderNum} · Pago confirmado`)}
      ${emailTitle('¡Gracias por tu <em>compra</em>!')}
      <p style="font-family:${SANS};font-size:14px;line-height:1.8;color:#44403C;margin:0 0 18px;text-align:center;">
        Hola ${escapeHtml(order.customer.firstName)}, recibimos tu pedido <strong style="color:#111111;">${safeOrderNum}</strong> y confirmamos tu pago. Adjuntamos tu <strong style="color:#111111;">comprobante de compra en PDF</strong> y te avisaremos por correo en cada etapa hasta que tus prendas lleguen a tus manos.
      </p>
      ${renderEmailProgressBar('approved')}
      ${summaryBlock}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FAF9F7;border:1px solid #E7E5E0;margin:20px 0 28px;">
        <tr>
          <td style="padding:18px 20px;font-family:${SANS};font-size:12px;color:#57534E;line-height:1.75;">
            <p style="font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#75716B;margin:0 0 8px;">${
              order.shippingMode === 'pickup_concepcion'
                ? 'Retiro en tienda · Espacio Huellas Concepción'
                : order.shippingMode === 'delivery_arauco'
                ? 'Delivery gratuito · Ciudad de Arauco (fines de semana)'
                : `Dirección de despacho · Blue Express${order.shippingMode === 'por_pagar' ? ' (Por pagar en destino)' : order.shippingCost === 0 ? ' (Envío gratis)' : ''}`
            }</p>
            <strong style="color:#111111;">${escapeHtml(order.customer.firstName)} ${escapeHtml(order.customer.lastName)}</strong><br/>
            ${escapeHtml(order.customer.address)}${order.customer.apartment ? ` (${escapeHtml(order.customer.apartment)})` : ''}<br/>
            ${escapeHtml(order.customer.commune)}, ${escapeHtml(order.customer.region)}
          </td>
        </tr>
      </table>
      ${emailButton(trackPageUrl, 'Rastrear mi pedido en vivo')}
    `,
      { preheader: `Pago confirmado para tu pedido ${order.orderNumber}. Sigue el envío en vivo.` }
    ),
  });

  // Pause briefly before the second send so Resend's 2 req/s rate limit is never triggered
  await sleep(600);

  const ownerResult = await sendEmail({
    to: DEFAULT_OWNER_EMAIL,
    subject: `Nuevo pedido pagado ${order.orderNumber} (${formatCLP(order.total)})`,
    attachments: receiptAttachments,
    html: wrapEditorialLayout(
      `
      ${emailEyebrow('Nueva venta confirmada')}
      ${emailTitle(`Pedido ${safeOrderNum}`)}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FAF9F7;border:1px solid #E7E5E0;margin:16px 0 20px;">
        <tr>
          <td style="padding:18px 20px;font-family:${SANS};font-size:13px;line-height:1.85;color:#44403C;">
            <strong style="color:#111111;">Clienta:</strong> ${escapeHtml(order.customer.firstName)} ${escapeHtml(order.customer.lastName)}<br/>
            <strong style="color:#111111;">RUT:</strong> ${escapeHtml(order.customer.rut)}<br/>
            <strong style="color:#111111;">Correo:</strong> ${escapeHtml(order.customer.email)}<br/>
            <strong style="color:#111111;">Teléfono:</strong> ${escapeHtml(order.customer.phone)}<br/>
            <strong style="color:#111111;">Despacho:</strong> ${escapeHtml(order.customer.address)}${order.customer.apartment ? ` (${escapeHtml(order.customer.apartment)})` : ''}, ${escapeHtml(order.customer.commune)}, ${escapeHtml(order.customer.region)}<br/>
            <strong style="color:#111111;">Modalidad entrega:</strong> ${
              order.shippingMode === 'por_pagar'
                ? '<span style="color:#B91C1C;font-weight:700;">POR PAGAR EN DESTINO (Blue Express)</span>'
                : order.shippingMode === 'pickup_concepcion'
                ? '<span style="color:#B91C1C;font-weight:700;">RETIRO ESPACIO HUELLAS CONCEPCIÓN (Castellón #396, 2° piso)</span>'
                : order.shippingMode === 'delivery_arauco'
                ? '<span style="color:#B91C1C;font-weight:700;">DELIVERY GRATUITO ARAUCO (Solo fines de semana)</span>'
                : order.shippingCost === 0
                ? 'Envío gratis Blue Express (compra desde $69.990)'
                : `Pagado en compra (${escapeHtml(formatCLP(order.shippingCost))})`
            }
          </td>
        </tr>
      </table>
      ${summaryBlock}
      <div style="margin-top:24px;">
        ${emailButton(adminUrl, 'Gestionar pedido en panel')}
      </div>
    `,
      {
        preheader: `Nueva venta de ${order.customer.firstName} ${order.customer.lastName} por ${formatCLP(order.total)}.`,
        showSignature: false,
      }
    ),
  });

  return { customerResult, ownerResult };
}

export async function sendOrderStatusUpdateEmail(order: Order): Promise<EmailSendResult> {
  const safeOrderNum = escapeHtml(order.orderNumber);
  const safeFirstName = escapeHtml(order.customer.firstName);
  const carrier = escapeHtml(order.trackingCarrier || 'Blue Express');
  const trackingNumber = order.trackingNumber ? escapeHtml(order.trackingNumber) : '';
  const trackPageUrl = `${STORE_BASE}/seguimiento?orden=${encodeURIComponent(order.orderNumber)}`;
  const latestEvent = order.carrierEvents?.[0];

  const statusConfig: Record<
    OrderStatus,
    { eyebrow: string; subject: string; title: string; body: string; preheader: string }
  > = {
    pending: {
      eyebrow: `Pedido ${safeOrderNum} · Recibido`,
      subject: `Pedido recibido ${order.orderNumber} — HACHIKO`,
      title: 'Recibimos tu <em>pedido</em>',
      body: `Hola ${safeFirstName}, registramos tu pedido <strong style="color:#111111;">${safeOrderNum}</strong>. Te avisaremos apenas se acredite el pago.`,
      preheader: `Recibimos tu pedido ${order.orderNumber}.`,
    },
    approved: {
      eyebrow: `Pedido ${safeOrderNum} · Pago confirmado`,
      subject: `Pago confirmado ${order.orderNumber} — HACHIKO`,
      title: '¡Tu pago fue <em>confirmado</em>!',
      body: `Hola ${safeFirstName}, confirmamos el pago de tu pedido <strong style="color:#111111;">${safeOrderNum}</strong>. Muy pronto comenzaremos a preparar tus prendas.`,
      preheader: `Pago confirmado para tu pedido ${order.orderNumber}.`,
    },
    in_process: {
      eyebrow: `Pedido ${safeOrderNum} · En preparación`,
      subject: `Estamos preparando tu pedido ${order.orderNumber} — HACHIKO`,
      title: 'Preparando tus <em>prendas</em>',
      body: `Hola ${safeFirstName}, tu pedido <strong style="color:#111111;">${safeOrderNum}</strong> ya está en preparación. Revisamos cada detalle cuidadosamente antes de embalarlo.`,
      preheader: `Estamos preparando tu pedido ${order.orderNumber} en Hachiko.`,
    },
    ready_to_ship: {
      eyebrow: `Pedido ${safeOrderNum} · Listo para envío`,
      subject: `Pedido listo para envío ${order.orderNumber} — HACHIKO`,
      title: '¡Listo para <em>envío</em>!',
      body: `Hola ${safeFirstName}, tu pedido <strong style="color:#111111;">${safeOrderNum}</strong> ya fue embalado y etiquetado. Está listo para ser entregado a <strong style="color:#111111;">${carrier}</strong> rumbo a ${escapeHtml(order.customer.commune)}.`,
      preheader: `Tu pedido ${order.orderNumber} ya está embalado y listo para entrega a ${order.trackingCarrier || 'Blue Express'}.`,
    },
    shipped: {
      eyebrow: `Pedido ${safeOrderNum} · Enviado`,
      subject: `¡Tu pedido ${order.orderNumber} fue enviado! — HACHIKO`,
      title: '¡Tu pedido va en <em>camino</em>!',
      body: `Hola ${safeFirstName}, ya entregamos tu pedido <strong style="color:#111111;">${safeOrderNum}</strong> a <strong style="color:#111111;">${carrier}</strong> con destino a ${escapeHtml(order.customer.commune)}, ${escapeHtml(order.customer.region)}.`,
      preheader: `¡Tu pedido ${order.orderNumber} ya va en camino con ${order.trackingCarrier || 'Blue Express'}!`,
    },
    out_for_delivery: {
      eyebrow: `Pedido ${safeOrderNum} · En reparto hoy`,
      subject: `Tu pedido ${order.orderNumber} está en reparto hoy — HACHIKO`,
      title: '¡En reparto <em>hoy</em>!',
      body: `Hola ${safeFirstName}, <strong style="color:#111111;">${carrier}</strong> informó que tu pedido <strong style="color:#111111;">${safeOrderNum}</strong> salió a reparto hacia tu dirección en ${escapeHtml(order.customer.commune)}.`,
      preheader: `Tu pedido ${order.orderNumber} está en reparto hoy hacia ${order.customer.commune}.`,
    },
    ready_for_pickup: {
      eyebrow: `Pedido ${safeOrderNum} · Listo para retiro`,
      subject: `¡Tu pedido ${order.orderNumber} está listo para retiro! — HACHIKO`,
      title: '¡Listo para <em>retiro</em>!',
      body: `Hola ${safeFirstName}, tu pedido <strong style="color:#111111;">${safeOrderNum}</strong> ya se encuentra disponible para retiro.`,
      preheader: `Tu pedido ${order.orderNumber} ya está listo para retiro.`,
    },
    delivered: {
      eyebrow: `Pedido ${safeOrderNum} · Entregado`,
      subject: `Pedido entregado ${order.orderNumber} — HACHIKO`,
      title: '¡Tu pedido fue <em>entregado</em>!',
      body: `Hola ${safeFirstName}, tu pedido <strong style="color:#111111;">${safeOrderNum}</strong> figura como entregado. Esperamos que disfrutes muchísimo tus prendas Hachiko.`,
      preheader: `Tu pedido ${order.orderNumber} fue entregado. ¡Que lo disfrutes!`,
    },
    rejected: {
      eyebrow: `Pedido ${safeOrderNum} · Aviso importante`,
      subject: `Actualización sobre tu pedido ${order.orderNumber} — HACHIKO`,
      title: 'Tu pago no pudo <em>procesarse</em>',
      body: `Hola ${safeFirstName}, el pago del pedido <strong style="color:#111111;">${safeOrderNum}</strong> fue rechazado o cancelado. Si necesitas ayuda, escríbenos por WhatsApp y lo resolvemos de inmediato.`,
      preheader: `Hubo un inconveniente con el pago de tu pedido ${order.orderNumber}.`,
    },
  };

  const cfg = statusConfig[order.status] || statusConfig.in_process;

  const porPagarBlock =
    order.shippingMode === 'por_pagar' &&
    ['ready_to_ship', 'shipped', 'out_for_delivery', 'ready_for_pickup'].includes(order.status)
      ? `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FAF9F7;border-left:3px solid #B91C1C;margin:18px 0;">
          <tr>
            <td style="padding:14px 18px;font-family:${SANS};font-size:12px;line-height:1.7;color:#44403C;">
              <strong style="color:#B91C1C;text-transform:uppercase;font-size:10px;letter-spacing:0.18em;">Modalidad · Envío por pagar en destino</strong><br/>
              Recuerda que elegiste <strong style="color:#111111;">Envío por pagar</strong>: cancelarás el costo del despacho directamente a ${carrier} al recibir o retirar tu paquete.
            </td>
          </tr>
        </table>
      `
      : '';

  const pickupBlock =
    order.status === 'ready_for_pickup' && order.pickupInstructions
      ? `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FAF9F7;border-left:3px solid #B91C1C;margin:18px 0;">
          <tr>
            <td style="padding:16px 18px;font-family:${SANS};font-size:13px;line-height:1.7;color:#111111;">
              <p style="font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#B91C1C;margin:0 0 6px;font-weight:600;">Dónde retirar tu pedido</p>
              ${escapeHtml(order.pickupInstructions)}
            </td>
          </tr>
        </table>
      `
      : '';

  const latestCarrierBlock = latestEvent
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#FAF9F7;border-left:3px solid #111111;margin:18px 0;">
        <tr>
          <td style="padding:14px 18px;font-family:${SANS};font-size:12px;line-height:1.7;color:#44403C;">
            <strong style="color:#111111;text-transform:uppercase;font-size:10px;letter-spacing:0.18em;">Último movimiento · ${carrier}</strong><br/>
            ${escapeHtml(latestEvent.message)}${latestEvent.location ? ` · ${escapeHtml(latestEvent.location)}` : ''}
          </td>
        </tr>
      </table>
    `
    : '';

  const trackingBlock = trackingNumber
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0;">
        <tr>
          <td align="center" bgcolor="#FAF9F7" style="background:#FAF9F7;border:1px solid #111111;padding:20px 16px;">
            <p style="font-family:${SANS};font-size:9px;letter-spacing:0.26em;text-transform:uppercase;color:#75716B;margin:0 0 8px;">
              Número de seguimiento · ${carrier}
            </p>
            <p style="font-family:monospace;font-size:21px;letter-spacing:0.2em;font-weight:700;color:#111111;margin:0;">
              ${trackingNumber}
            </p>
          </td>
        </tr>
      </table>
      ${
        order.trackingUrl
          ? `<div style="margin:0 0 12px;">${emailButton(order.trackingUrl, `Rastrear en ${carrier}`, 'primary')}</div>`
          : ''
      }
    `
    : '';

  const itemsPreview = order.items?.length ? renderOrderItemsTable(order, false) : '';

  let statusAttachments: EmailAttachment[] | undefined;
  if (order.status === 'approved') {
    try {
      const pdfBuffer = await generateOrderReceiptPdf(order);
      const safeFileOrder = order.orderNumber.replace(/[^A-Za-z0-9_-]/g, '');
      statusAttachments = [
        {
          filename: `Boleta-${safeFileOrder || 'HACHIKO'}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ];
    } catch (pdfErr) {
      console.error('Error generating receipt PDF attachment for status email:', pdfErr);
    }
  }

  return sendEmail({
    to: order.customer.email,
    subject: cfg.subject,
    attachments: statusAttachments,
    html: wrapEditorialLayout(
      `
      ${emailEyebrow(cfg.eyebrow)}
      ${emailTitle(cfg.title)}
      <p style="font-family:${SANS};font-size:14px;line-height:1.8;color:#44403C;margin:0 0 18px;text-align:center;">
        ${cfg.body}
      </p>
      ${renderEmailProgressBar(order.status)}
      ${porPagarBlock}
      ${pickupBlock}
      ${latestCarrierBlock}
      ${trackingBlock}
      <div style="margin:18px 0 8px;">
        ${emailButton(trackPageUrl, 'Ver seguimiento en vivo', trackingNumber && order.trackingUrl ? 'outline' : 'primary')}
      </div>
      ${itemsPreview}
    `,
      { preheader: cfg.preheader }
    ),
  });
}

export async function sendTestEmail(toEmail: string): Promise<EmailSendResult> {
  return sendEmail({
    to: toEmail,
    subject: 'HACHIKO — Confirmación de correo activo',
    html: wrapEditorialLayout(
      `
      ${emailEyebrow('Correo oficial verificado')}
      ${emailTitle('Tu tienda está <em>lista</em>')}
      <p style="font-family:${SANS};font-size:14px;line-height:1.8;color:#44403C;margin:0 0 22px;text-align:center;">
        Así recibirán tus clientas las confirmaciones de compra, el cupón de bienvenida <strong style="color:#111111;">10% OFF</strong> y cada actualización de seguimiento con Blue Express.
      </p>
      ${renderEmailProgressBar('shipped')}
      <div style="margin-top:24px;">
        ${emailButton(STORE_BASE, 'Visitar tiendahachiko.cl')}
      </div>
    `,
      { preheader: 'Vista previa oficial de los correos automáticos de HACHIKO — By Daniela Durán.' }
    ),
  });
}
