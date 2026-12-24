export interface ProductColorOption {
  name: string;
  hex: string;
}

export interface FixedColorItem extends ProductColorOption {
  id: string;
  group: 'Neutros' | 'Cálidos & Rojos' | 'Verdes & Azules' | 'Rosas & Morados' | 'Especiales';
  aliases?: string[];
}

/**
 * Paleta oficial y fija de colores HACHIKO.
 * Garantiza uniformidad visual exacta (mismo tono y nombre) en productos nuevos y antiguos.
 */
export const HACHIKO_FIXED_COLORS: FixedColorItem[] = [
  // Neutros
  { id: 'negro', name: 'Negro', hex: '#0A0A0A', group: 'Neutros', aliases: ['negra', 'black'] },
  { id: 'blanco', name: 'Blanco', hex: '#FFFFFF', group: 'Neutros', aliases: ['blanca', 'white', 'marfil'] },
  { id: 'crudo', name: 'Crudo', hex: '#F3EEE4', group: 'Neutros', aliases: ['off white', 'hueso', 'crema', 'ivory'] },
  { id: 'beige', name: 'Beige', hex: '#D8C7B2', group: 'Neutros', aliases: ['arena', 'nude', 'topo'] },
  { id: 'camel', name: 'Camel', hex: '#B08968', group: 'Neutros', aliases: ['tostado', 'cafe claro', 'café claro'] },
  { id: 'chocolate', name: 'Chocolate', hex: '#4A3423', group: 'Neutros', aliases: ['cafe', 'café', 'marron', 'marrón', 'brown'] },
  { id: 'gris', name: 'Gris', hex: '#7A7A7A', group: 'Neutros', aliases: ['plomo', 'grafito', 'gray', 'grey'] },

  // Cálidos & Rojos
  { id: 'rojo', name: 'Rojo', hex: '#B81D24', group: 'Cálidos & Rojos', aliases: ['roja', 'rojo carmesi', 'rojo carmesí', 'red'] },
  { id: 'burdeo', name: 'Burdeo', hex: '#691C2F', group: 'Cálidos & Rojos', aliases: ['vino', 'guinda', 'bordeaux', 'burgundy'] },
  { id: 'terracota', name: 'Terracota', hex: '#B8523A', group: 'Cálidos & Rojos', aliases: ['oxido', 'óxido', 'ladrillo'] },
  { id: 'coral', name: 'Coral', hex: '#E86A58', group: 'Cálidos & Rojos', aliases: ['salmon', 'salmón'] },
  { id: 'naranjo', name: 'Naranjo', hex: '#E0702A', group: 'Cálidos & Rojos', aliases: ['naranja', 'orange'] },
  { id: 'amarillo', name: 'Amarillo', hex: '#F2D338', group: 'Cálidos & Rojos', aliases: ['amarilla', 'yellow'] },
  { id: 'mantequilla', name: 'Mantequilla', hex: '#F5E8A3', group: 'Cálidos & Rojos', aliases: ['amarillo mantequilla', 'butter'] },
  { id: 'mostaza', name: 'Mostaza', hex: '#C89B2B', group: 'Cálidos & Rojos' },

  // Rosas & Morados
  { id: 'rosa-bebe', name: 'Rosa Bebé', hex: '#F2C4D0', group: 'Rosas & Morados', aliases: ['rosa pastel', 'rosado claro', 'palo rosa'] },
  { id: 'rosado', name: 'Rosado', hex: '#E888A8', group: 'Rosas & Morados', aliases: ['rosa', 'pink', 'chicle'] },
  { id: 'fucsia', name: 'Fucsia', hex: '#C81D77', group: 'Rosas & Morados', aliases: ['magenta'] },
  { id: 'malva', name: 'Malva', hex: '#C585B3', group: 'Rosas & Morados', aliases: ['lila', 'lavanda'] },
  { id: 'morado', name: 'Morado', hex: '#5B2C6F', group: 'Rosas & Morados', aliases: ['violeta', 'purpura', 'púrpura', 'uva'] },

  // Verdes & Azules
  { id: 'verde-pistacho', name: 'Verde Pistacho', hex: '#8FB56E', group: 'Verdes & Azules', aliases: ['pistacho', 'verde lima', 'lima'] },
  { id: 'verde-olivo', name: 'Verde Olivo', hex: '#556B45', group: 'Verdes & Azules', aliases: ['olivo', 'verde militar', 'musgo', 'oliva'] },
  { id: 'verde-esmeralda', name: 'Verde Esmeralda', hex: '#1E6B52', group: 'Verdes & Azules', aliases: ['verde', 'esmeralda', 'verde botella'] },
  { id: 'calipso', name: 'Calipso', hex: '#4AA8A6', group: 'Verdes & Azules', aliases: ['turquesa', 'agua marina', 'menta'] },
  { id: 'celeste', name: 'Celeste', hex: '#8BBEE8', group: 'Verdes & Azules', aliases: ['azul cielo', 'sky'] },
  { id: 'azul', name: 'Azul', hex: '#2B4C8C', group: 'Verdes & Azules', aliases: ['azul rey', 'azul francia', 'blue'] },
  { id: 'azul-marino', name: 'Azul Marino', hex: '#162447', group: 'Verdes & Azules', aliases: ['marino', 'navy'] },

  // Especiales / Brillos / Estampados
  { id: 'beige-lentejuelas', name: 'Beige con Lentejuelas', hex: '#DED1BA', group: 'Especiales', aliases: ['beige lentejuelas'] },
  { id: 'gris-lentejuelas', name: 'Gris con Lentejuelas', hex: '#525251', group: 'Especiales', aliases: ['gris lentejuelas'] },
  { id: 'dorado', name: 'Dorado', hex: '#C9A44C', group: 'Especiales', aliases: ['oro', 'gold'] },
  { id: 'plateado', name: 'Plateado', hex: '#C0C0C0', group: 'Especiales', aliases: ['plata', 'silver'] },
  { id: 'animal-print', name: 'Animal Print', hex: '#9C7146', group: 'Especiales', aliases: ['leopardo', 'estampado'] },
];

export const COLOR_GROUPS: FixedColorItem['group'][] = [
  'Neutros',
  'Cálidos & Rojos',
  'Rosas & Morados',
  'Verdes & Azules',
  'Especiales',
];

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

const COLOR_LOOKUP = new Map<string, FixedColorItem>();
for (const color of HACHIKO_FIXED_COLORS) {
  COLOR_LOOKUP.set(normalizeKey(color.name), color);
  COLOR_LOOKUP.set(normalizeKey(color.id), color);
  if (color.aliases) {
    for (const alias of color.aliases) {
      COLOR_LOOKUP.set(normalizeKey(alias), color);
    }
  }
}

/**
 * Matches any legacy or input color name to its canonical fixed Hachiko palette entry.
 */
export function matchFixedColor(name: string): FixedColorItem | null {
  if (!name) return null;
  return COLOR_LOOKUP.get(normalizeKey(name)) || null;
}

/**
 * Normalizes a list of owner-defined custom colors added to the fixed palette.
 * Deduplicates against both the base fixed palette and itself.
 */
export function sanitizeCustomColors(raw: unknown): ProductColorOption[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: ProductColorOption[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rawName = String((item as { name?: unknown }).name || '')
      .replace(/<[^>]*>/g, '')
      .trim()
      .slice(0, 40);
    const rawHex = String((item as { hex?: unknown }).hex || '').trim();
    if (!rawName) continue;

    // Skip if it already matches a built-in fixed color
    if (matchFixedColor(rawName)) continue;

    const key = normalizeKey(rawName);
    if (seen.has(key)) continue;
    seen.add(key);

    result.push({
      name: rawName,
      hex: /^#[0-9A-Fa-f]{6}$/.test(rawHex)
        ? rawHex.toUpperCase()
        : /^#[0-9A-Fa-f]{3}$/.test(rawHex)
        ? rawHex.toUpperCase()
        : '#0A0A0A',
    });
    if (result.length >= 80) break;
  }

  return result;
}

/**
 * Normalizes a product's color array (old or new) against both the fixed Hachiko palette
 * and any owner-added persistent customColors, unifying hex codes, fixing typos/gender variants
 * (e.g. "Blanca" -> "Blanco", or "Blanco" saved with wrong red hex -> "#FFFFFF"), and deduplicating cleanly.
 */
export function normalizeProductColors(
  colors: unknown,
  customColors: ProductColorOption[] = []
): ProductColorOption[] {
  if (!Array.isArray(colors)) {
    return [{ name: 'Negro', hex: '#0A0A0A' }];
  }

  const customLookup = new Map<string, ProductColorOption>();
  for (const c of customColors) {
    if (c?.name) customLookup.set(normalizeKey(c.name), c);
  }

  const seen = new Set<string>();
  const result: ProductColorOption[] = [];

  for (const item of colors) {
    if (!item || typeof item !== 'object') continue;
    const rawName = String((item as { name?: unknown }).name || '').trim();
    const rawHex = String((item as { hex?: unknown }).hex || '').trim();
    if (!rawName) continue;

    const matchedFixed = matchFixedColor(rawName);
    const matchedCustom = !matchedFixed ? customLookup.get(normalizeKey(rawName)) : undefined;
    const canonical: ProductColorOption = matchedFixed
      ? { name: matchedFixed.name, hex: matchedFixed.hex }
      : matchedCustom
      ? { name: matchedCustom.name, hex: matchedCustom.hex }
      : {
          name: rawName.slice(0, 40),
          hex: /^#[0-9A-Fa-f]{3,6}$/.test(rawHex) ? rawHex : '#0A0A0A',
        };

    const key = normalizeKey(canonical.name);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(canonical);
    }
  }

  return result.length > 0 ? result : [{ name: 'Negro', hex: '#0A0A0A' }];
}
