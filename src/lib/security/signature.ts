import crypto from 'crypto';

/**
 * Validates Mercado Pago Webhook signatures (x-signature header)
 * Format: ts=12345678,v1=abcdef...
 */
export function verifyMercadoPagoSignature(
  signatureHeader: string | null,
  requestId: string | null,
  rawBody: string,
  secretKey: string
): boolean {
  if (!signatureHeader || !secretKey) {
    // If secret key is not set, skip in development mode
    return true;
  }

  try {
    const parts = signatureHeader.split(',');
    let ts = '';
    let v1 = '';

    for (const part of parts) {
      const [key, val] = part.split('=');
      if (key.trim() === 'ts') ts = val.trim();
      if (key.trim() === 'v1') v1 = val.trim();
    }

    if (!ts || !v1) return false;

    // Check timestamp freshness (within 10 minutes) to prevent replay attacks
    const tsNumber = parseInt(ts, 10);
    const now = Math.floor(Date.now() / 1000);
    if (Math.abs(now - tsNumber) > 600) {
      console.warn('⚠️ Webhook timestamp expired (replay attack protection)');
      return false;
    }

    // Build signed manifest
    const manifest = `id:${requestId || ''};request-id:${requestId || ''};ts:${ts};`;
    const hmac = crypto.createHmac('sha256', secretKey);
    hmac.update(manifest);
    const expectedSignature = hmac.digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(v1, 'utf-8'),
      Buffer.from(expectedSignature, 'utf-8')
    );
  } catch (err) {
    console.error('Error verifying webhook signature:', err);
    return false;
  }
}
