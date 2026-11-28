import fs from 'fs';
import path from 'path';
import { Product } from '@/types';
import { PRODUCTS as DEFAULT_PRODUCTS, CATEGORIES as DEFAULT_CATEGORIES } from '@/data/products';

const DATA_DIR = path.join(process.cwd(), 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const CATEGORIES_FILE = path.join(DATA_DIR, 'categories.json');

export interface CategoryItem {
  id: string;
  label: string;
}

function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  // Seed default products if not exists
  if (!fs.existsSync(PRODUCTS_FILE)) {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(DEFAULT_PRODUCTS, null, 2), 'utf-8');
  }

  // Seed default categories if not exists
  if (!fs.existsSync(CATEGORIES_FILE)) {
    fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(DEFAULT_CATEGORIES, null, 2), 'utf-8');
  }
}

export function getStoreProducts(): Product[] {
  try {
    ensureDataFiles();
    const content = fs.readFileSync(PRODUCTS_FILE, 'utf-8');
    return JSON.parse(content);
  } catch (err) {
    console.error('Error reading products:', err);
    return DEFAULT_PRODUCTS;
  }
}

export function saveProduct(product: Product): Product {
  ensureDataFiles();
  const products = getStoreProducts();
  const idx = products.findIndex((p) => p.id === product.id);

  if (idx >= 0) {
    products[idx] = product;
  } else {
    products.unshift(product);
  }

  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), 'utf-8');
  return product;
}

export function deleteProduct(id: string): boolean {
  ensureDataFiles();
  const products = getStoreProducts();
  const filtered = products.filter((p) => p.id !== id);
  if (filtered.length !== products.length) {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(filtered, null, 2), 'utf-8');
    return true;
  }
  return false;
}

export function getStoreCategories(): CategoryItem[] {
  try {
    ensureDataFiles();
    const content = fs.readFileSync(CATEGORIES_FILE, 'utf-8');
    return JSON.parse(content);
  } catch (err) {
    console.error('Error reading categories:', err);
    return DEFAULT_CATEGORIES;
  }
}

export function saveCategory(category: CategoryItem): CategoryItem {
  ensureDataFiles();
  const categories = getStoreCategories();
  const idx = categories.findIndex((c) => c.id === category.id);

  if (idx >= 0) {
    categories[idx] = category;
  } else {
    categories.push(category);
  }

  fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(categories, null, 2), 'utf-8');
  return category;
}

export function deleteCategory(id: string): boolean {
  ensureDataFiles();
  if (id === 'todos') return false; // Never delete 'todos'
  const categories = getStoreCategories();
  const filtered = categories.filter((c) => c.id !== id);
  if (filtered.length !== categories.length) {
    fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(filtered, null, 2), 'utf-8');
    return true;
  }
  return false;
}
