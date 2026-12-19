-- ============================================================
-- HACHIKO STORE — Supabase Database & Storage Schema (Producción Limpia)
-- Ejecutar en: Supabase Dashboard > SQL Editor > New Query
-- ============================================================

-- 1. CATEGORÍAS
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. PRODUCTOS
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  price INT NOT NULL CHECK (price >= 0),
  original_price INT,
  category TEXT NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  category_label TEXT NOT NULL DEFAULT '',
  images TEXT[] DEFAULT '{}',
  sizes TEXT[] DEFAULT '{S,M,L}',
  colors JSONB DEFAULT '[{"name":"Negro","hex":"#000000"}]',
  description TEXT DEFAULT '',
  details TEXT[] DEFAULT '{}',
  care_instructions TEXT[] DEFAULT '{}',
  is_new_arrival BOOLEAN DEFAULT FALSE,
  is_best_seller BOOLEAN DEFAULT FALSE,
  in_stock BOOLEAN DEFAULT TRUE,
  rating NUMERIC(2,1) DEFAULT 0.0,
  reviews_count INT DEFAULT 0,
  made_in TEXT DEFAULT 'Hachiko Chile',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. PEDIDOS
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  date TIMESTAMPTZ DEFAULT NOW(),
  items JSONB NOT NULL DEFAULT '[]',
  subtotal INT NOT NULL DEFAULT 0,
  shipping_cost INT NOT NULL DEFAULT 0,
  discount INT NOT NULL DEFAULT 0,
  total INT NOT NULL DEFAULT 0,
  customer JSONB NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','in_process','ready_to_ship','shipped','out_for_delivery','ready_for_pickup','delivered','rejected')),
  payment_method TEXT NOT NULL DEFAULT 'mercadopago',
  payment_id TEXT,
  preference_id TEXT,
  tracking_number TEXT,
  tracking_carrier TEXT DEFAULT 'Blue Express',
  tracking_url TEXT,
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  status_history JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Migración idempotente para bases de datos ya creadas:
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending','approved','in_process','ready_to_ship','shipped','out_for_delivery','ready_for_pickup','delivered','rejected'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_number TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_carrier TEXT DEFAULT 'Blue Express';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_url TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipped_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS status_history JSONB NOT NULL DEFAULT '[]';

-- 4. TEXTOS DEL SITIO (CMS)
CREATE TABLE IF NOT EXISTS site_texts (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. OPINIONES REALES DE CLIENTAS
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  author TEXT NOT NULL,
  instagram_handle TEXT,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  date TEXT NOT NULL,
  comment TEXT NOT NULL,
  product_name TEXT NOT NULL DEFAULT 'Tienda Hachiko',
  product_id TEXT,
  verified BOOLEAN DEFAULT FALSE,
  photo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. SUSCRIPTORAS (10% OFF PRIMERA COMPRA & NOVEDADES)
CREATE TABLE IF NOT EXISTS subscribers (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  source TEXT NOT NULL DEFAULT 'welcome_popup',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. ÍNDICES
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_in_stock ON products(in_stock);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(date DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_created ON reviews(created_at DESC);

-- 8. TRIGGERS
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_updated ON products;
CREATE TRIGGER trg_products_updated
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated ON orders;
CREATE TRIGGER trg_orders_updated
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

DROP TRIGGER IF EXISTS trg_site_texts_updated ON site_texts;
CREATE TRIGGER trg_site_texts_updated
  BEFORE UPDATE ON site_texts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 9. ROW LEVEL SECURITY (RLS)
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_texts ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscribers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read categories" ON categories;
CREATE POLICY "Public can read categories" ON categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can read products" ON products;
CREATE POLICY "Public can read products" ON products FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can read site texts" ON site_texts;
CREATE POLICY "Public can read site texts" ON site_texts FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public can read reviews" ON reviews;
CREATE POLICY "Public can read reviews" ON reviews FOR SELECT USING (true);

DROP POLICY IF EXISTS "Service role full access categories" ON categories;
CREATE POLICY "Service role full access categories"
  ON categories FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role full access products" ON products;
CREATE POLICY "Service role full access products"
  ON products FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role full access orders" ON orders;
CREATE POLICY "Service role full access orders"
  ON orders FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role full access site texts" ON site_texts;
CREATE POLICY "Service role full access site texts"
  ON site_texts FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role full access reviews" ON reviews;
CREATE POLICY "Service role full access reviews"
  ON reviews FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role full access subscribers" ON subscribers;
CREATE POLICY "Service role full access subscribers"
  ON subscribers FOR ALL USING (auth.role() = 'service_role') WITH CHECK (auth.role() = 'service_role');

-- 10. BUCKET DE IMÁGENES PARA PRENDAS (Público)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images"
  ON storage.objects FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Service role manage product images" ON storage.objects;
CREATE POLICY "Service role manage product images"
  ON storage.objects FOR ALL
  USING (bucket_id = 'product-images' AND auth.role() = 'service_role')
  WITH CHECK (bucket_id = 'product-images' AND auth.role() = 'service_role');

-- 11. CATEGORÍAS OFICIALES HACHIKO (SIN PRODUCTOS DE DEMOSTRACIÓN)
INSERT INTO categories (id, label, sort_order) VALUES
  ('todos', 'Todos', 0),
  ('vestidos', 'Vestidos', 1),
  ('tops-poleras', 'Tops y poleras', 2),
  ('bikinis', 'Bikinis', 3),
  ('pantalones-faldas', 'Pantalones/faldas', 4),
  ('accesorios', 'Accesorios', 5)
ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label, sort_order = EXCLUDED.sort_order;
