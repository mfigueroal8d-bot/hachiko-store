'use client';

import React, { useState, useEffect } from 'react';
import { PRODUCTS as DEFAULT_PRODUCTS, CATEGORIES as DEFAULT_CATEGORIES } from '@/data/products';
import { Product } from '@/types';
import { ProductCard } from './ProductCard';
import { SlidersHorizontal } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

export function ProductGrid() {
  const t = useSiteTexts();
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [categories, setCategories] = useState<{ id: string; label: string }[]>(DEFAULT_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('todos');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  // Fetch updated catalog from server
  useEffect(() => {
    fetch('/api/products')
      .then((res) => res.json())
      .then((data) => {
        if (data.products && Array.isArray(data.products)) {
          setProducts(data.products);
        }
        if (data.categories && Array.isArray(data.categories)) {
          setCategories(data.categories);
        }
      })
      .catch(console.error);
  }, []);

  const filteredProducts = products.filter((p) => {
    if (selectedCategory === 'todos') return true;
    return p.category === selectedCategory;
  }).sort((a, b) => {
    if (sortBy === 'price-asc') return a.price - b.price;
    if (sortBy === 'price-desc') return b.price - a.price;
    return 0;
  });

  return (
    <section id="catalogo" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28">
      {/* Humanized Warm Header */}
      <div className="text-center max-w-xl mx-auto mb-14">
        <span className="text-xs uppercase tracking-[0.2em] text-red-600 font-bold">
          {t.catalogTag}
        </span>
        <h2 className="text-3xl sm:text-4xl font-serif font-light text-black mt-2 mb-3">
          {t.catalogTitle}
        </h2>
        <p className="text-xs sm:text-sm text-surface-500 font-normal leading-relaxed">
          {t.catalogSubtitle}
        </p>
      </div>

      {/* Category Pills & Sort Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-8 mb-10">
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-5 py-2 rounded-full text-xs font-semibold tracking-wider uppercase transition whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-black text-white shadow-sm'
                  : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto text-xs text-surface-500">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Ordenar:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-surface-100 rounded-full px-3.5 py-1.5 text-xs text-black focus:outline-none font-semibold cursor-pointer"
          >
            <option value="featured">Destacados</option>
            <option value="price-asc">Menor a mayor precio</option>
            <option value="price-desc">Mayor a menor precio</option>
          </select>
        </div>
      </div>

      {/* Grid of Products (2 columns on mobile, 4 columns on desktop) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 sm:gap-x-7 gap-y-12 sm:gap-y-16">
        {filteredProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
