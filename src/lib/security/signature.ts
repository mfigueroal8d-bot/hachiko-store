import crypto from 'crypto';

/**
 * Validates Mercado Pago Webhook signatures (x-signature header).
 * Official format: ts=12345678,v1=abcdef...
 * Official manifest: id:[data.id_url];request-id:[x-request-id_header];ts:[ts_header];
 */
export function verifyMercadoPagoSignature(
  signatureHeader: string | null,
  requestId: string | null,
  dataId: string | null,
  secretKey: string
): boolean {
  if (!secretKey) {
    // Signature secret not configured
    return true;
  }

  // Fail closed when secretKey IS configured and signature header is missing
  if (!signatureHeader) {
    return false;
  }

  try {
    const parts = signatureHeader.split(',');
    let ts = '';
    let v1 = '';

    for (const part of parts) {
      const eqIdx = part.indexOf('=');
      if (eqIdx === -1) continue;
      const key = part.slice(0, eqIdx).trim();
      const val = part.slice(eqIdx + 1).trim();
      if (key === 'ts') ts = val;
      if (key === 'v1') v1 = val;
    }

    if (!ts || !v1 || !/^[a-f0-9]{64}$/i.test(v1)) return false;

    // Check timestamp freshness (within 10 minutes) to prevent replay attacks
    const tsNumber = parseInt(ts, 10);
    if (!Number.isFinite(tsNumber)) return false;
    const now = Math.floor(Date.now() / 1000);
    if (Math.abs(now - tsNumber) > 600) {
      console.warn('Webhook timestamp expired (replay attack protection)');
      return false;
    }

    // Build official Mercado Pago manifest (omitting empty segments per docs)
    const manifestParts: string[] = [];
    if (dataId) manifestParts.push(`id:${dataId.toLowerCase()};`);
    if (requestId) manifestParts.push(`request-id:${requestId};`);
    manifestParts.push(`ts:${ts};`);
    const manifest = manifestParts.join('');

    const expectedSignature = crypto
      .createHmac('sha256', secretKey)
      .update(manifest)
      .digest('hex');

    const providedBuf = Buffer.from(v1.toLowerCase(), 'utf8');
    const expectedBuf = Buffer.from(expectedSignature.toLowerCase(), 'utf8');
    if (providedBuf.length !== expectedBuf.length) return false;

    return crypto.timingSafeEqual(providedBuf, expectedBuf);
  } catch (err) {
    console.error('Error verifying webhook signature:', err);
    return false;
  }
}
