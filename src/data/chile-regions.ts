export interface Region {
  id: string;
  name: string;
  comunas: string[];
  baseShippingCost: number;
}

export const CHILE_REGIONS: Region[] = [
  {
    id: 'RM',
    name: 'Región Metropolitana de Santiago',
    baseShippingCost: 2990,
    comunas: [
      'Santiago', 'Las Condes', 'Providencia', 'Vitacura', 'Lo Barnechea', 'Ñuñoa',
      'La Reina', 'Peñalolén', 'Macul', 'San Miguel', 'La Florida', 'Maipú',
      'Pudahuel', 'Quilicura', 'Huechuraba', 'Recoleta', 'Independencia', 'Quinta Normal',
      'Estación Central', 'Cerrillos', 'San Bernardo', 'Puente Alto', 'Colina', 'Lampa',
      'Chicureo', 'Talagante', 'Buin', 'Paine', 'Melipilla', 'Peñaflor'
    ].sort(),
  },
  {
    id: 'V',
    name: 'Región de Valparaíso',
    baseShippingCost: 3990,
    comunas: [
      'Viña del Mar', 'Valparaíso', 'Concón', 'Quilpué', 'Villa Alemana',
      'Quillota', 'San Antonio', 'La Calera', 'Los Andes', 'San Felipe', 'Limache', 'Casablanca'
    ].sort(),
  },
  {
    id: 'VIII',
    name: 'Región del Biobío',
    baseShippingCost: 4490,
    comunas: [
      'Concepción', 'San Pedro de la Paz', 'Talcahuano', 'Chiguayante',
      'Hualpén', 'Coronel', 'Los Ángeles', 'Chillán', 'Tomé', 'Penco'
    ].sort(),
  },
  {
    id: 'IV',
    name: 'Región de Coquimbo',
    baseShippingCost: 4490,
    comunas: ['La Serena', 'Coquimbo', 'Ovalle', 'Illapel', 'Vicuña', 'Salamanca'].sort(),
  },
  {
    id: 'VI',
    name: "Región del Libertador General Bernardo O'Higgins",
    baseShippingCost: 3990,
    comunas: ['Rancagua', 'Machalí', 'San Fernando', 'Rengo', 'Pichilemu', 'Santa Cruz'].sort(),
  },
  {
    id: 'VII',
    name: 'Región del Maule',
    baseShippingCost: 4290,
    comunas: ['Talca', 'Curicó', 'Linares', 'Constitución', 'Molina', 'Cauquenes'].sort(),
  },
  {
    id: 'IX',
    name: 'Región de La Araucanía',
    baseShippingCost: 4690,
    comunas: ['Temuco', 'Padre Las Casas', 'Villarrica', 'Pucón', 'Angol', 'Victoria'].sort(),
  },
  {
    id: 'X',
    name: 'Región de Los Lagos',
    baseShippingCost: 4990,
    comunas: ['Puerto Montt', 'Puerto Varas', 'Osorno', 'Castro', 'Ancud', 'Frutillar'].sort(),
  },
  {
    id: 'II',
    name: 'Región de Antofagasta',
    baseShippingCost: 5490,
    comunas: ['Antofagasta', 'Calama', 'Tocopilla', 'Mejillones', 'San Pedro de Atacama'].sort(),
  },
  {
    id: 'I',
    name: 'Región de Tarapacá',
    baseShippingCost: 5990,
    comunas: ['Iquique', 'Alto Hospicio', 'Pozo Almonte', 'Pica'].sort(),
  },
  {
    id: 'XV',
    name: 'Región de Arica y Parinacota',
    baseShippingCost: 6490,
    comunas: ['Arica', 'Camarones', 'Putre'].sort(),
  },
  {
    id: 'III',
    name: 'Región de Atacama',
    baseShippingCost: 4990,
    comunas: ['Copiapó', 'Vallenar', 'Caldera', 'Chañaral'].sort(),
  },
  {
    id: 'XIV',
    name: 'Región de Los Ríos',
    baseShippingCost: 4690,
    comunas: ['Valdivia', 'La Unión', 'Río Bueno', 'Panguipulli'].sort(),
  },
  {
    id: 'XI',
    name: 'Región de Aysén',
    baseShippingCost: 6990,
    comunas: ['Coyhaique', 'Puerto Aysén', 'Chile Chico', 'Cochrane'].sort(),
  },
  {
    id: 'XII',
    name: 'Región de Magallanes y de la Antártica Chilena',
    baseShippingCost: 7490,
    comunas: ['Punta Arenas', 'Puerto Natales', 'Porvenir'].sort(),
  },
];

export const FREE_SHIPPING_THRESHOLD = 60000; // Free shipping over $60.000 CLP
