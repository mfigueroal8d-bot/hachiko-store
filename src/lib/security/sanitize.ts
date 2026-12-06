/**
 * Robust input sanitization and anti-injection utilities.
 * Protects against XSS, injection, prototype pollution and payload bombs.
 */

// Strips HTML/control characters and limits length without corrupting text or URLs
export function sanitizeString(input: unknown, maxLength = 255): string {
  if (typeof input !== 'string') return '';

  return input
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLength);
}

// Validates safe HTTP(S) URLs or local upload paths (blocks javascript:, data:, etc.)
export function sanitizeUrl(input: unknown, maxLength = 600): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim().slice(0, maxLength);
  if (!trimmed) return '';

  if (trimmed.startsWith('/')) {
    // Disallow protocol-relative //evil.com
    if (trimmed.startsWith('//')) return '';
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }

  return '';
}

// Strict email validator & normalizer
export function sanitizeEmail(email: unknown): string {
  if (typeof email !== 'string') return '';
  const clean = email.trim().toLowerCase().slice(0, 150);
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(clean)) {
    throw new Error('El correo electrónico no tiene un formato válido.');
  }
  return clean;
}

// Phone normalizer (Chilean format +56 9 ...)
export function sanitizePhone(phone: unknown): string {
  if (typeof phone !== 'string') return '';
  const digits = phone.replace(/[^0-9]/g, '').slice(0, 15);
  if (digits.length < 8) {
    throw new Error('El teléfono ingresado es demasiado corto.');
  }
  return digits;
}

// Deep clone object without prototype pollution
export function safeClone<T>(obj: T): T {
  return JSON.parse(
    JSON.stringify(obj, (key, value) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        return undefined;
      }
      return value;
    })
  );
}
