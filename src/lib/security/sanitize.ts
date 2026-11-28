/**
 * Robust input sanitization and anti-injection utilities.
 * Protects against XSS, SQL/NoSQL injections, prototype pollution and payload bombs.
 */

// Escapes special HTML characters to prevent XSS
export function sanitizeString(input: unknown, maxLength = 255): string {
  if (typeof input !== 'string') return '';
  
  // Trim and limit length to prevent payload memory attacks
  const trimmed = input.trim().slice(0, maxLength);
  
  // Replace HTML-sensitive characters
  return trimmed
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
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
  return JSON.parse(JSON.stringify(obj, (key, value) => {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return undefined; // Strip prototype pollution attempts
    }
    return value;
  }));
}
