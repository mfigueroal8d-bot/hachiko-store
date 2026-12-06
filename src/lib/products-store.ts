import fs from 'fs';
import path from 'path';
import { Product } from '@/types';
import { PRODUCTS as DEFAULT_PRODUCTS, CATEGORIES as DEFAULT_CATEGORIES } from '@/data/products';
import { getSupabaseAdmin } from './supabase';

export interface CategoryItem {
  id: string;
  label: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const CATEGORIES_FILE = path.join(DATA_DIR, 'categories.json');

function ensureLocalFiles() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PRODUCTS_FILE)) {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(DEFAULT_PRODUCTS, null, 2), 'utf-8');
  }
  if (!fs.existsSync(CATEGORIES_FILE)) {
    fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(DEFAULT_CATEGORIES, null, 2), 'utf-8');
  }
}

/** Convert DB row → Product (camelCase) */
function rowToProduct(row: any): Product {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    price: row.price,
    originalPrice: row.original_price ?? undefined,
    category: row.category,
    categoryLabel: row.category_label,
    images: row.images || [],
    sizes: row.sizes || [],
    colors: typeof row.colors === 'string' ? JSON.parse(row.colors) : row.colors || [],
    description: row.description || '',
    details: row.details || [],
    careInstructions: row.care_instructions || [],
    isNewArrival: row.is_new_arrival ?? false,
    isBestSeller: row.is_best_seller ?? false,
    inStock: row.in_stock ?? true,
    rating: parseFloat(row.rating) || 5.0,
    reviewsCount: row.reviews_count || 0,
    madeIn: row.made_in || 'Hecho en Chile',
  };
}

/** Convert Product → DB row (snake_case) */
function productToRow(product: Product) {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    original_price: product.originalPrice ?? null,
    category: product.category,
    category_label: product.categoryLabel,
    images: product.images,
    sizes: product.sizes,
    colors: product.colors,
    description: product.description,
    details: product.details,
    care_instructions: product.careInstructions,
    is_new_arrival: product.isNewArrival ?? false,
    is_best_seller: product.isBestSeller ?? false,
    in_stock: product.inStock !== false,
    rating: product.rating || 5.0,
    reviews_count: product.reviewsCount || 0,
    made_in: product.madeIn || 'Hecho en Chile',
  };
}

// ——— PRODUCTS ———

export async function getStoreProducts(): Promise<Product[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    try {
      ensureLocalFiles();
      return JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf-8'));
    } catch {
      return DEFAULT_PRODUCTS;
    }
  }

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Supabase error fetching products:', error.message);
    return DEFAULT_PRODUCTS;
  }

  // If DB table is freshly created and still empty, return defaults cleanly
  if (!data || data.length === 0) {
    return DEFAULT_PRODUCTS;
  }
  return data.map(rowToProduct);
}

export async function getProductById(id: string): Promise<Product | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const all = await getStoreProducts();
    return all.find((p) => p.id === id) || null;
  }

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    return DEFAULT_PRODUCTS.find((p) => p.id === id) || null;
  }
  return rowToProduct(data);
}

export async function saveProduct(product: Product): Promise<Product> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    ensureLocalFiles();
    const products = await getStoreProducts();
    const idx = products.findIndex((p) => p.id === product.id);
    if (idx >= 0) {
      products[idx] = product;
    } else {
      products.unshift(product);
    }
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), 'utf-8');
    return product;
  }

  const row = productToRow(product);
  const { data, error } = await supabase
    .from('products')
    .upsert(row, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    console.error('Supabase error saving product:', error.message);
    throw new Error(error.message);
  }
  return rowToProduct(data);
}

export async function deleteProduct(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    ensureLocalFiles();
    const products = await getStoreProducts();
    const filtered = products.filter((p) => p.id !== id);
    if (filtered.length !== products.length) {
      fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(filtered, null, 2), 'utf-8');
      return true;
    }
    return false;
  }

  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) {
    console.error('Supabase error deleting product:', error.message);
    return false;
  }
  return true;
}

// ——— CATEGORIES ———

export async function getStoreCategories(): Promise<CategoryItem[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    try {
      ensureLocalFiles();
      return JSON.parse(fs.readFileSync(CATEGORIES_FILE, 'utf-8'));
    } catch {
      return DEFAULT_CATEGORIES;
    }
  }

  const { data, error } = await supabase
    .from('categories')
    .select('id, label')
    .order('sort_order', { ascending: true });

  if (error || !data || data.length === 0) {
    if (error) console.error('Supabase error fetching categories:', error.message);
    return DEFAULT_CATEGORIES;
  }
  return data;
}

export async function saveCategory(category: CategoryItem): Promise<CategoryItem> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    ensureLocalFiles();
    const categories = await getStoreCategories();
    const idx = categories.findIndex((c) => c.id === category.id);
    if (idx >= 0) {
      categories[idx] = category;
    } else {
      categories.push(category);
    }
    fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(categories, null, 2), 'utf-8');

    // Sync categoryLabel on matching products
    const products = await getStoreProducts();
    let changed = false;
    const updatedProducts = products.map((p) => {
      if (p.category === category.id && p.categoryLabel !== category.label) {
        changed = true;
        return { ...p, categoryLabel: category.label };
      }
      return p;
    });
    if (changed) {
      fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(updatedProducts, null, 2), 'utf-8');
    }
    return category;
  }

  const { data, error } = await supabase
    .from('categories')
    .upsert({ id: category.id, label: category.label }, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    console.error('Supabase error saving category:', error.message);
    throw new Error(error.message);
  }

  // Keep product category_label in sync when editing category name
  await supabase
    .from('products')
    .update({ category_label: category.label })
    .eq('category', category.id);

  return { id: data.id, label: data.label };
}

export async function deleteCategory(id: string): Promise<boolean> {
  if (id === 'todos') return false;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    ensureLocalFiles();
    const categories = await getStoreCategories();
    const filtered = categories.filter((c) => c.id !== id);
    if (filtered.length !== categories.length) {
      fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(filtered, null, 2), 'utf-8');
      return true;
    }
    return false;
  }

  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) {
    console.error('Supabase error deleting category:', error.message);
    return false;
  }
  return true;
}
