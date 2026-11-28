/**
 * Formats a number to Chilean Peso (CLP) currency format, e.g. $26.990
 */
export function formatCLP(amount: number): string {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Calculates monthly installments e.g. "3 cuotas sin interés de $8.997"
 */
export function getInstallments(amount: number, cuotas: number = 3): {
  count: number;
  amount: number;
  formatted: string;
} {
  const cuotaAmount = Math.round(amount / cuotas);
  return {
    count: cuotas,
    amount: cuotaAmount,
    formatted: `${cuotas} cuotas sin interés de ${formatCLP(cuotaAmount)}`,
  };
}

/**
 * Validates a Chilean RUT (Rol Único Tributario)
 */
export function validateRUT(rut: string): boolean {
  if (!rut || typeof rut !== 'string') return false;
  
  // Clean dots, dashes and spaces
  const cleanRut = rut.replace(/[^0-9kK]/g, '').toUpperCase();
  if (cleanRut.length < 8 || cleanRut.length > 9) return false;

  const body = cleanRut.slice(0, -1);
  const dv = cleanRut.slice(-1);

  let sum = 0;
  let multiplier = 2;

  for (let i = body.length - 1; i >= 0; i--) {
    sum += parseInt(body.charAt(i), 10) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const expectedDvNumber = 11 - (sum % 11);
  let expectedDv = '';
  if (expectedDvNumber === 11) expectedDv = '0';
  else if (expectedDvNumber === 10) expectedDv = 'K';
  else expectedDv = expectedDvNumber.toString();

  return dv === expectedDv;
}

/**
 * Formats a raw RUT string into standard display format: 12.345.678-K
 */
export function formatRUT(rut: string): string {
  const clean = rut.replace(/[^0-9kK]/g, '').toUpperCase();
  if (!clean) return '';
  if (clean.length === 1) return clean;

  const dv = clean.slice(-1);
  let body = clean.slice(0, -1);

  // Add thousand dots
  body = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${body}-${dv}`;
}
