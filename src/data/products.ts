import { Product } from '@/types';

// Catálogo limpio sin productos de demostración; las prendas reales se gestionan desde /admin y Supabase
export const PRODUCTS: Product[] = [];

export const CATEGORIES = [
  { id: 'todos', label: 'Todos' },
  { id: 'vestidos', label: 'Vestidos' },
  { id: 'tops-poleras', label: 'Tops y poleras' },
  { id: 'bikinis', label: 'Bikinis' },
  { id: 'pantalones-faldas', label: 'Pantalones/faldas' },
  { id: 'accesorios', label: 'Accesorios' },
];
