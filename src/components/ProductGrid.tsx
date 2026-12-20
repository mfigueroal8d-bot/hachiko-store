'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { CATEGORIES as DEFAULT_CATEGORIES } from '@/data/products';
import { Product } from '@/types';
import { ProductCard } from './ProductCard';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { Instagram } from 'lucide-react';

interface ProductGridProps {
  defaultFilter?: string;
}

export function ProductGrid({ defaultFilter = 'nuevos' }: ProductGridProps) {
  const t = useSiteTexts();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [categories, setCategories] = useState<{ id: string; label: string }[]>(DEFAULT_CATEGORIES);
  const [selectedFilter, setSelectedFilter] = useState<string>(defaultFilter);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  useEffect(() => {
    const queryCat = searchParams.get('categoria');
    if (queryCat) {
      setSelectedFilter(queryCat);
    }
  }, [searchParams]);

  useEffect(() => {
    const onFilterEvent = (e: Event) => {
      const custom = e as CustomEvent<{ filter: string }>;
      if (custom.detail?.filter) {
        setSelectedFilter(custom.detail.filter);
      }
    };
    window.addEventListener('hachiko:catalog-filter', onFilterEvent);
    return () => window.removeEventListener('hachiko:catalog-filter', onFilterEvent);
  }, []);

  useEffect(() => {
    fetch('/api/products', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data.products && Array.isArray(data.products)) {
          setProducts(data.products);
        }
        if (data.categories && Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(data.categories);
        }
      })
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const filterTabs = [
    { id: 'nuevos', label: 'Nuevos ingresos' },
    { id: 'todos', label: 'Todos' },
    { id: 'mas-vendidos', label: 'Más vendidos' },
    ...categories.filter((c) => c.id !== 'todos'),
  ];

  const hasTaggedNewArrivals = products.some((p) => Boolean(p.isNewArrival));

  const filteredProducts = products
    .filter((p) => {
      if (selectedFilter === 'todos') return true;
      if (selectedFilter === 'nuevos') return hasTaggedNewArrivals ? Boolean(p.isNewArrival) : true;
      if (selectedFilter === 'mas-vendidos') return Boolean(p.isBestSeller);
      return p.category === selectedFilter;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      return 0;
    });

  const activeTabLabel =
    filterTabs.find((tab) => tab.id === selectedFilter)?.label || 'Colección';

  return (
    <section
      id="catalogo"
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 scroll-mt-20 min-w-0"
    >
      {/* Minimalist Editorial Header */}
      <div className="text-center max-w-lg mx-auto mb-14">
        <p className="text-[10px] uppercase tracking-[0.26em] text-surface-500">
          {t.catalogTag}
        </p>
        <h2 className="text-3xl sm:text-4xl font-serif font-light text-black mt-2 mb-3">
          {selectedFilter === 'todos' ? t.catalogTitle : activeTabLabel}
        </h2>
        <p className="text-xs sm:text-sm text-surface-500 font-light leading-relaxed">
          {t.catalogSubtitle}
        </p>
      </div>

      {/* Minimalist Underlined Filter Bar & Sort */}
      <div className="w-full min-w-0 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-surface-200 pb-3 mb-10 sm:mb-12">
        <div className="w-full min-w-0 flex items-center gap-5 sm:gap-6 overflow-x-auto no-scrollbar pb-1 md:pb-0">
          {filterTabs.map((tab) => {
            const isActive = selectedFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedFilter(tab.id)}
                className={`text-[11px] uppercase tracking-[0.16em] pb-2 whitespace-nowrap transition border-b ${
                  isActive
                    ? 'text-black border-black font-medium'
                    : 'text-surface-400 border-transparent hover:text-black'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto flex-shrink-0 text-[11px] text-surface-500">
          <span className="uppercase tracking-[0.14em]">Ordenar:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')}
            className="bg-transparent text-xs text-black focus:outline-none cursor-pointer font-normal"
          >
            <option value="featured">Destacados</option>
            <option value="price-asc">Precio: menor a mayor</option>
            <option value="price-desc">Precio: mayor a menor</option>
          </select>
        </div>
      </div>

      {/* Products Grid or Calm Empty State */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 sm:gap-x-7 gap-y-12">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-3">
              <div className="aspect-[3/4] bg-surface-100 animate-pulse" />
              <div className="h-3 w-2/3 bg-surface-100 animate-pulse" />
              <div className="h-3 w-1/3 bg-surface-100 animate-pulse" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="py-20 px-6 text-center bg-ivory border border-surface-200/80">
          <p className="text-[10px] uppercase tracking-[0.26em] text-surface-400 mb-3">
            {activeTabLabel}
          </p>
          <h3 className="text-2xl font-serif font-light text-black mb-2">
            Próximamente en tienda
          </h3>
          <p className="text-xs text-surface-500 max-w-md mx-auto leading-relaxed font-light mb-7">
            Estamos preparando nuestras próximas piezas para esta categoría. Síguenos en Instagram para enterarte primero de cada lanzamiento.
          </p>
          <a
            href={t.instagramUrl || 'https://www.instagram.com/tiendahachiko.cl/'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 border border-black text-black hover:bg-black hover:text-white text-[11px] uppercase tracking-[0.2em] transition"
          >
            <Instagram className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>{t.instagramHandle || '@tiendahachiko.cl'}</span>
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3.5 sm:gap-x-6 lg:gap-x-7 gap-y-9 sm:gap-y-12 lg:gap-y-16">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
