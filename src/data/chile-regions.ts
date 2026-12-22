export interface Region {
  id: string;
  name: string;
  comunas: string[];
  baseShippingCost: number;
  zoneLabel: string;
}

export const FREE_SHIPPING_THRESHOLD = 69990; // Envío gratis desde $69.990 en productos

export const BLUE_EXPRESS_TARIFF_SUMMARY = [
  { destination: 'Región del Biobío', price: 3100 },
  { destination: 'Santiago (Región Metropolitana)', price: 4300 },
  { destination: 'Otras regiones de zona centro', price: 4300 },
  { destination: 'Zonas extremas', price: 5200 },
];

export const PICKUP_CONCEPCION_INFO = {
  title: 'Retiro Espacio Huellas Concepción',
  locationNote: 'Ubicado a pasos de tribunales en el centro de Concepción.',
  address: 'Castellón #396, segundo piso, Concepción',
  hours: 'Lunes a Viernes de 11:00 a 19:00 hrs · Sábado de 11:00 a 16:00 hrs',
  storagePolicy:
    'El retiro es gratuito por permanecer ahí 7 días; luego te cobrarán $500 por cada 7 días adicionales que pase el paquete ahí, por ello recuerda retirar a tiempo.',
};

export const DELIVERY_ARAUCO_INFO = {
  title: 'Delivery Gratuito — Ciudad de Arauco',
  schedule: 'Solo los fines de semana',
  note: 'Ingresa tu dirección exacta en la ciudad de Arauco donde deseas recibir tu pedido.',
};

export const CHILE_REGIONS: Region[] = [
  {
    id: 'VIII',
    name: 'Región del Biobío',
    zoneLabel: 'Región del Biobío',
    baseShippingCost: 3100,
    comunas: [
      'Arauco', 'Cañete', 'Chiguayante', 'Concepción', 'Coronel', 'Curanilahue',
      'Hualpén', 'Hualqui', 'Laja', 'Lebu', 'Los Álamos', 'Los Ángeles',
      'Lota', 'Mulchén', 'Nacimiento', 'Penco', 'San Pedro de la Paz',
      'Santa Juana', 'Talcahuano', 'Tomé', 'Yumbel',
    ].sort(),
  },
  {
    id: 'RM',
    name: 'Región Metropolitana de Santiago',
    zoneLabel: 'Santiago',
    baseShippingCost: 4300,
    comunas: [
      'Buin', 'Cerrillos', 'Chicureo', 'Colina', 'Estación Central', 'Huechuraba',
      'Independencia', 'La Florida', 'La Reina', 'Lampa', 'Las Condes',
      'Lo Barnechea', 'Macul', 'Maipú', 'Melipilla', 'Ñuñoa', 'Paine',
      'Peñaflor', 'Peñalolén', 'Providencia', 'Pudahuel', 'Puente Alto',
      'Quilicura', 'Quinta Normal', 'Recoleta', 'San Bernardo', 'San Miguel',
      'Santiago', 'Talagante', 'Vitacura',
    ].sort(),
  },
  {
    id: 'XVI',
    name: 'Región de Ñuble',
    zoneLabel: 'Zona centro',
    baseShippingCost: 4300,
    comunas: [
      'Bulnes', 'Chillán', 'Chillán Viejo', 'Coelemu', 'Coihueco',
      'Quillón', 'Quirihue', 'San Carlos', 'Yungay',
    ].sort(),
  },
  {
    id: 'V',
    name: 'Región de Valparaíso',
    zoneLabel: 'Zona centro',
    baseShippingCost: 4300,
    comunas: [
      'Casablanca', 'Concón', 'La Calera', 'Limache', 'Los Andes',
      'Quillota', 'Quilpué', 'San Antonio', 'San Felipe', 'Valparaíso',
      'Villa Alemana', 'Viña del Mar',
    ].sort(),
  },
  {
    id: 'IV',
    name: 'Región de Coquimbo',
    zoneLabel: 'Zona centro',
    baseShippingCost: 4300,
    comunas: ['Coquimbo', 'Illapel', 'La Serena', 'Ovalle', 'Salamanca', 'Vicuña'].sort(),
  },
  {
    id: 'VI',
    name: "Región del Libertador General Bernardo O'Higgins",
    zoneLabel: 'Zona centro',
    baseShippingCost: 4300,
    comunas: ['Machalí', 'Pichilemu', 'Rancagua', 'Rengo', 'San Fernando', 'Santa Cruz'].sort(),
  },
  {
    id: 'VII',
    name: 'Región del Maule',
    zoneLabel: 'Zona centro',
    baseShippingCost: 4300,
    comunas: ['Cauquenes', 'Constitución', 'Curicó', 'Linares', 'Molina', 'Talca'].sort(),
  },
  {
    id: 'IX',
    name: 'Región de La Araucanía',
    zoneLabel: 'Zona centro',
    baseShippingCost: 4300,
    comunas: ['Angol', 'Padre Las Casas', 'Pucón', 'Temuco', 'Victoria', 'Villarrica'].sort(),
  },
  {
    id: 'XIV',
    name: 'Región de Los Ríos',
    zoneLabel: 'Zona centro',
    baseShippingCost: 4300,
    comunas: ['La Unión', 'Panguipulli', 'Río Bueno', 'Valdivia'].sort(),
  },
  {
    id: 'X',
    name: 'Región de Los Lagos',
    zoneLabel: 'Zona centro',
    baseShippingCost: 4300,
    comunas: ['Ancud', 'Castro', 'Frutillar', 'Osorno', 'Puerto Montt', 'Puerto Varas'].sort(),
  },
  {
    id: 'III',
    name: 'Región de Atacama',
    zoneLabel: 'Zona extrema',
    baseShippingCost: 5200,
    comunas: ['Caldera', 'Chañaral', 'Copiapó', 'Vallenar'].sort(),
  },
  {
    id: 'II',
    name: 'Región de Antofagasta',
    zoneLabel: 'Zona extrema',
    baseShippingCost: 5200,
    comunas: ['Antofagasta', 'Calama', 'Mejillones', 'San Pedro de Atacama', 'Tocopilla'].sort(),
  },
  {
    id: 'I',
    name: 'Región de Tarapacá',
    zoneLabel: 'Zona extrema',
    baseShippingCost: 5200,
    comunas: ['Alto Hospicio', 'Iquique', 'Pica', 'Pozo Almonte'].sort(),
  },
  {
    id: 'XV',
    name: 'Región de Arica y Parinacota',
    zoneLabel: 'Zona extrema',
    baseShippingCost: 5200,
    comunas: ['Arica', 'Camarones', 'Putre'].sort(),
  },
  {
    id: 'XI',
    name: 'Región de Aysén',
    zoneLabel: 'Zona extrema',
    baseShippingCost: 5200,
    comunas: ['Chile Chico', 'Cochrane', 'Coyhaique', 'Puerto Aysén'].sort(),
  },
  {
    id: 'XII',
    name: 'Región de Magallanes y de la Antártica Chilena',
    zoneLabel: 'Zona extrema',
    baseShippingCost: 5200,
    comunas: ['Porvenir', 'Puerto Natales', 'Punta Arenas'].sort(),
  },
];
