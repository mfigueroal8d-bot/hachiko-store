-- ============================================================
-- HACHIKO STORE — Supabase Database & Storage Schema
-- Ejecutar completo en: Supabase Dashboard > SQL Editor > New Query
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
  rating NUMERIC(2,1) DEFAULT 5.0,
  reviews_count INT DEFAULT 0,
  made_in TEXT DEFAULT 'Hecho en Chile',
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
    CHECK (status IN ('pending','approved','in_process','rejected','shipped','delivered')),
  payment_method TEXT NOT NULL DEFAULT 'mercadopago',
  payment_id TEXT,
  preference_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. ÍNDICES
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_in_stock ON products(in_stock);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(date DESC);

-- 5. TRIGGER DE ACTUALIZACIÓN AUTOMÁTICA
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

-- 6. ROW LEVEL SECURITY (RLS)
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read categories" ON categories;
CREATE POLICY "Public can read categories"
  ON categories FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Public can read products" ON products;
CREATE POLICY "Public can read products"
  ON products FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Service role full access categories" ON categories;
CREATE POLICY "Service role full access categories"
  ON categories FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role full access products" ON products;
CREATE POLICY "Service role full access products"
  ON products FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role full access orders" ON orders;
CREATE POLICY "Service role full access orders"
  ON orders FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

-- 7. BUCKET DE IMÁGENES PARA PRENDAS (Público)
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
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Service role manage product images" ON storage.objects;
CREATE POLICY "Service role manage product images"
  ON storage.objects FOR ALL
  USING (bucket_id = 'product-images' AND auth.role() = 'service_role')
  WITH CHECK (bucket_id = 'product-images' AND auth.role() = 'service_role');

-- 8. CATEGORÍAS INICIALES
INSERT INTO categories (id, label, sort_order) VALUES
  ('todos', 'Todo el Catálogo', 0),
  ('vestidos', 'Vestidos', 1),
  ('tops-corsets', 'Tops & Corsets', 2),
  ('swimwear', 'Swimwear', 3),
  ('calzado', 'Calzado & Cuero', 4),
  ('faldas-shorts', 'Faldas & Shorts', 5),
  ('polerones', 'Polerones', 6)
ON CONFLICT (id) DO NOTHING;

-- 9. PRENDAS INICIALES
INSERT INTO products (id, name, slug, price, original_price, category, category_label, images, sizes, colors, description, details, care_instructions, is_new_arrival, is_best_seller, in_stock, rating, reviews_count, made_in) VALUES
(
  'hachiko-01',
  'Top Vivienne Lazos',
  'top-vivienne-lazos',
  26990, 32990,
  'tops-corsets', 'Tops & Corsets',
  ARRAY['https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1000&auto=format&fit=crop&q=80','https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1000&auto=format&fit=crop&q=80'],
  ARRAY['XS','S','M','L'],
  '[{"name":"Rosado Pastel","hex":"#F4C2C2"},{"name":"Negro Onyx","hex":"#111111"},{"name":"Blanco Nieve","hex":"#FFFFFF"}]'::jsonb,
  'Top drapeado con escote en V profundo y lazo posterior ajustable.',
  ARRAY['Drapeado frontal anatómico','Tirantes cruzados ajustables','Tejido con 8% de spandex','Hecho en Chile por talleres locales'],
  ARRAY['Lavar a mano con agua fría','No usar blanqueadores','Secar a la sombra'],
  TRUE, TRUE, TRUE, 4.9, 342, 'Hecho en Chile'
),
(
  'hachiko-02',
  'Corset Imperial Velvet',
  'corset-imperial-velvet',
  34990, 42990,
  'tops-corsets', 'Tops & Corsets',
  ARRAY['https://images.unsplash.com/photo-1550614000-4895a10e1bfd?w=1000&auto=format&fit=crop&q=80','https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=1000&auto=format&fit=crop&q=80'],
  ARRAY['XS','S','M','L','XL'],
  '[{"name":"Azul Real","hex":"#1D3557"},{"name":"Vino Tinto","hex":"#781D2A"},{"name":"Negro Profundo","hex":"#0A0A0A"}]'::jsonb,
  'Corset estructurado con varillas flexibles y acabado en velvet premium.',
  ARRAY['12 varillas flexibles','Cierre acordonado posterior','Copas preformadas','Forro 100% algodón'],
  ARRAY['Lavado en seco recomendado','No centrifugar','Guardar colgado'],
  FALSE, TRUE, TRUE, 5.0, 512, 'Hecho en Chile'
),
(
  'hachiko-03',
  'Vestido Gala Rouge Asimétrico',
  'vestido-gala-rouge-asimetrico',
  49990, 65990,
  'vestidos', 'Vestidos',
  ARRAY['https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=1000&auto=format&fit=crop&q=80','https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=1000&auto=format&fit=crop&q=80'],
  ARRAY['XS','S','M','L'],
  '[{"name":"Rojo Carmesí","hex":"#A63446"},{"name":"Negro Satinado","hex":"#161616"},{"name":"Champagne Gold","hex":"#E0C9A6"}]'::jsonb,
  'Vestido de fiesta con escote asimétrico a un hombro y lazo dramático.',
  ARRAY['Corte al sesgo favorecedor','Abertura lateral sutil','Cremallera invisible lateral','Satén de seda pesada'],
  ARRAY['Lavar a mano con jabón neutro','Planchar por el revés con vapor suave'],
  TRUE, TRUE, TRUE, 4.8, 189, 'Diseño Exclusivo Hachiko'
),
(
  'hachiko-04',
  'Bikini Cabo Striped Set',
  'bikini-cabo-striped-set',
  36990, 45990,
  'swimwear', 'Swimwear',
  ARRAY['https://images.unsplash.com/photo-1574015974293-817f0ebebb74?w=1000&auto=format&fit=crop&q=80','https://images.unsplash.com/photo-1544441893-675973e31985?w=1000&auto=format&fit=crop&q=80'],
  ARRAY['XS','S','M','L','XL'],
  '[{"name":"Verde Cabo Rayas","hex":"#2A9D8F"},{"name":"Azul Océano Rayas","hex":"#264653"},{"name":"Terracota Sunset","hex":"#E76F51"}]'::jsonb,
  'Set de bikini con estampado a rayas de inspiración resort.',
  ARRAY['Top con copas removibles','Herrajes bañados en oro','Protección UV UPF 50+','Tejido italiano Econyl'],
  ARRAY['Enjuagar con agua dulce después de cada uso','No retorcer','Secar a la sombra'],
  TRUE, FALSE, TRUE, 4.9, 97, 'Colección Resort 2026'
),
(
  'hachiko-05',
  'Enterizo Halter Scarlet',
  'enterizo-halter-scarlet',
  39990, 52990,
  'swimwear', 'Swimwear',
  ARRAY['https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=1000&auto=format&fit=crop&q=80','https://images.unsplash.com/photo-1516762689617-e1cffcef479d?w=1000&auto=format&fit=crop&q=80'],
  ARRAY['XS','S','M','L'],
  '[{"name":"Rojo Rubí Brillante","hex":"#B22222"},{"name":"Negro Classic","hex":"#000000"},{"name":"Café Mocca","hex":"#4A3525"}]'::jsonb,
  'Traje de baño enterizo con escote halter profundo y corte alto en caderas.',
  ARRAY['Escote halter ajustable','Efecto faja reductora','Espalda descubierta baja','Resistente al cloro'],
  ARRAY['Lavar a mano en agua fría','Secar extendido horizontalmente'],
  FALSE, TRUE, TRUE, 4.9, 228, 'Hecho en Chile'
),
(
  'hachiko-06',
  'Zapatos Slingback 100% Cuero Zebra & Wine',
  'zapatos-slingback-cuero-zebra-wine',
  69990, 89990,
  'calzado', 'Calzado & Zapatos',
  ARRAY['https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=1000&auto=format&fit=crop&q=80','https://images.unsplash.com/photo-1518049362265-d5b2a6467637?w=1000&auto=format&fit=crop&q=80'],
  ARRAY['35','36','37','38','39','40'],
  '[{"name":"Wine & Zebra","hex":"#581845"},{"name":"All Black Cuero","hex":"#1C1C1C"}]'::jsonb,
  'Zapatos de punta triangular en cuero legítimo con detalles grabados.',
  ARRAY['100% Cuero vacuno chileno','Taco curvado 6.5 cm','Hebilla metálica plateada','Plantilla memory foam','Producción artesanal en Chile'],
  ARRAY['Limpiar con paño seco suave','Aplicar crema neutra para cuero','No mojar'],
  TRUE, TRUE, TRUE, 5.0, 164, '100% Cuero Hecho en Chile'
),
(
  'hachiko-07',
  'Falda Midi Plisada Caramel',
  'falda-midi-plisada-caramel',
  32990, 38990,
  'faldas-shorts', 'Faldas & Shorts',
  ARRAY['https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=1000&auto=format&fit=crop&q=80','https://images.unsplash.com/photo-1509631179647-0177331693ae?w=1000&auto=format&fit=crop&q=80'],
  ARRAY['XS','S','M','L'],
  '[{"name":"Caramelo Dulce","hex":"#C68B59"},{"name":"Negro Azabache","hex":"#1A1A1A"},{"name":"Verde Oliva","hex":"#556B2F"}]'::jsonb,
  'Falda midi de pretina alta elasticada con plisado permanente fino.',
  ARRAY['Cintura elasticada','Largo midi elegante','No necesita planchado'],
  ARRAY['Lavar en ciclo delicado','Secar colgado de la pretina'],
  FALSE, FALSE, TRUE, 4.7, 88, 'Hecho en Chile'
),
(
  'hachiko-08',
  'Polerón Oversize Hachiko Club',
  'poleron-oversize-hachiko-club',
  38990, 46990,
  'polerones', 'Polerones & Sweaters',
  ARRAY['https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=1000&auto=format&fit=crop&q=80','https://images.unsplash.com/photo-1578587018452-892bacefd3f2?w=1000&auto=format&fit=crop&q=80'],
  ARRAY['S','M','L','XL'],
  '[{"name":"Azul Marino Profundo","hex":"#1C2541"},{"name":"Gris Melange","hex":"#D8D8D8"},{"name":"Vino Borgoña","hex":"#660708"}]'::jsonb,
  'Polerón con corte extra oversize en algodón premium perchado interior.',
  ARRAY['Algodón pesado 380 GSM','Capucha doble estructurada','Bordado tonal','Corte unisex relaxed fit'],
  ARRAY['Lavar al revés con agua fría','No usar secadora a alta temperatura'],
  FALSE, TRUE, TRUE, 4.9, 421, 'Diseño Exclusivo Hachiko'
)
ON CONFLICT (id) DO NOTHING;

-- 10. TEXTOS DEL SITIO (CMS)
CREATE TABLE IF NOT EXISTS site_texts (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_site_texts_updated ON site_texts;
CREATE TRIGGER trg_site_texts_updated
  BEFORE UPDATE ON site_texts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE site_texts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read site texts" ON site_texts;
CREATE POLICY "Public can read site texts"
  ON site_texts FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Service role full access site texts" ON site_texts;
CREATE POLICY "Service role full access site texts"
  ON site_texts FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
