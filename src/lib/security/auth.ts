import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';

export const ADMIN_COOKIE_NAME = 'hachiko_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getAdminPassword(): string | null {
  const configured = process.env.ADMIN_PASSWORD;
  if (configured && configured.length > 0) return configured;
  // Never fall back to a default password in production (fail closed)
  if (process.env.NODE_ENV === 'production') return null;
  return 'hachiko2026';
}

function getSigningSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('ADMIN_SESSION_SECRET is required in production.');
  }
  return `dev-hachiko-secret-${getAdminPassword() || 'local'}`;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function timingSafeStringEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function signPayload(payload: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex');
}

export function verifyAdminPassword(password: string): boolean {
  const expected = getAdminPassword();
  if (!expected || !password) return false;
  return timingSafeStringEqual(password, expected);
}

export function createAdminSessionToken(): string {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = `${expiresAt}.${nonce}`;
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  const [expiresStr, nonce, providedSig] = parts;
  const expiresAt = Number(expiresStr);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;
  if (!/^[a-f0-9]{64}$/i.test(providedSig)) return false;

  try {
    const payload = `${expiresStr}.${nonce}`;
    const expectedSig = signPayload(payload);
    return timingSafeStringEqual(providedSig, expectedSig);
  } catch {
    return false;
  }
}

export function createOrderReceiptToken(orderId: string): string {
  return signPayload(`order_receipt:${orderId}`);
}

export function verifyOrderReceiptToken(
  orderId: string,
  token: string | undefined | null
): boolean {
  if (!orderId || !token || !/^[a-f0-9]{64}$/i.test(token)) return false;
  try {
    const expected = createOrderReceiptToken(orderId);
    return timingSafeStringEqual(token, expected);
  } catch {
    return false;
  }
}

export function isAdminRequest(req?: NextRequest): boolean {
  if (req) {
    const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    return verifyAdminSessionToken(token);
  }
  const cookieStore = cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}
