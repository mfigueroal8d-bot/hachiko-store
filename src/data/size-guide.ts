export interface SizeGuideRow {
  size: 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
  jeansCL: string;
  bust: string;
  waist: string;
  hip: string;
}

/**
 * Tabla oficial de tallas HACHIKO — Bikinis y Vestidos (medidas corporales en cm).
 */
export const HACHIKO_SIZE_GUIDE_SUBTITLE =
  'BIKINIS · VESTIDOS · MEDIDAS CORPORALES EN CM';

export const HACHIKO_SIZE_GUIDE_ROWS: SizeGuideRow[] = [
  { size: 'XS', jeansCL: '34 – 36', bust: '78 – 83', waist: '60 – 67', hip: '86 – 95' },
  { size: 'S', jeansCL: '36 – 38', bust: '84 – 89', waist: '68 – 76', hip: '96 – 105' },
  { size: 'M', jeansCL: '38 – 40', bust: '90 – 95', waist: '77 – 82', hip: '106 – 111' },
  { size: 'L', jeansCL: '40 – 42', bust: '96 – 101', waist: '83 – 88', hip: '112 – 117' },
  { size: 'XL', jeansCL: '42 – 44', bust: '102 – 109', waist: '89 – 96', hip: '118 – 125' },
  { size: 'XXL', jeansCL: '44 – 46/48', bust: '110 – 119', waist: '97 – 107', hip: '126 – 137' },
];

export const HACHIKO_STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;
export const HACHIKO_ADMIN_SIZES = ['Única', 'XS', 'S', 'M', 'L', 'XL', 'XXL'] as const;

export const HACHIKO_SIZE_TIPS = [
  {
    key: 'top' as const,
    title: 'Top:',
    description: 'guíate por tu medida de busto.',
  },
  {
    key: 'bottom' as const,
    title: 'Calzón:',
    description: 'guíate por tu medida de cadera.',
  },
  {
    key: 'onepiece' as const,
    title: 'Entero:',
    description: 'considera las tres medidas.',
  },
];

export const HACHIKO_FABRIC_NOTE =
  'Nuestros bikinis están confeccionados con lycra DuPont de alta elasticidad, lo que permite que se adapten a diferentes tipos de cuerpo.';

export const HACHIKO_BETWEEN_SIZES_NOTE =
  'Si estás entre dos tallas, elige la menor para un ajuste más ceñido o la mayor si prefieres mayor cobertura y comodidad.';

export function getSizeJeansEquivalence(size: string): string | null {
  const clean = size.trim().toUpperCase();
  const row = HACHIKO_SIZE_GUIDE_ROWS.find((r) => r.size === clean);
  return row ? `Jeans CL ${row.jeansCL}` : null;
}
