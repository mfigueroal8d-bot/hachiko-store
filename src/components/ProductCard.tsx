'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Product } from '@/types';
import { formatCLP } from '@/lib/formatters';
import { useCart } from '@/context/CartContext';
import { Plus, Star } from 'lucide-react';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem, setQuickViewProduct } = useCart();
  const [selectedColor, setSelectedColor] = useState(
    product.colors[0] || { name: 'Negro', hex: '#111111' }
  );
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'M');
  const [isHovered, setIsHovered] = useState(false);

  const discountPercent =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addItem(product, selectedSize, selectedColor, 1);
  };

  return (
    <article
      className="group flex flex-col bg-transparent relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Clean Architectural 3:4 Image Frame */}
      <div
        onClick={() => setQuickViewProduct(product)}
        className="relative aspect-[3/4] w-full overflow-hidden bg-surface-100 cursor-pointer"
      >
        <Image
          src={product.images[0] || '/logo-black.png'}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className={`object-cover object-center transition-all duration-700 ${
            isHovered && product.images[1] ? 'opacity-0 scale-[1.03]' : 'opacity-100 scale-100'
          }`}
        />

        {product.images[1] && (
          <Image
            src={product.images[1]}
            alt={`${product.name} — vista alternativa`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-cover object-center transition-all duration-700 absolute inset-0 ${
              isHovered ? 'opacity-100 scale-[1.03]' : 'opacity-0 scale-100'
            }`}
          />
        )}

        {/* Minimal Monochrome Tags */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {discountPercent > 0 && (
            <span className="bg-black text-white text-[9px] tracking-[0.18em] px-2 py-0.5 uppercase">
              -{discountPercent}%
            </span>
          )}
          {product.isNewArrival && (
            <span className="bg-white/95 text-black text-[9px] tracking-[0.18em] px-2 py-0.5 uppercase">
              Nuevo
            </span>
          )}
          {!product.inStock && (
            <span className="bg-surface-900/90 text-white text-[9px] tracking-[0.18em] px-2 py-0.5 uppercase">
              Agotado
            </span>
          )}
        </div>

        {/* Subtle Hover Quick Add Bar (Desktop/Laptop; mobile taps card to open quick view) */}
        {product.inStock && (
          <div className="hidden sm:block absolute inset-x-0 bottom-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <button
              type="button"
              onClick={handleQuickAdd}
              className="w-full bg-white/95 backdrop-blur-sm text-black py-3 text-[10px] uppercase tracking-[0.2em] font-medium hover:bg-black hover:text-white transition flex items-center justify-center gap-1.5 border-t border-surface-200/80"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Agregar · {selectedSize}</span>
            </button>
          </div>
        )}
      </div>

      {/* Minimalist Product Info */}
      <div className="pt-3.5 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3
            onClick={() => setQuickViewProduct(product)}
            className="text-xs font-normal tracking-wide text-black hover:opacity-60 cursor-pointer transition line-clamp-1"
          >
            {product.name}
          </h3>
        </div>

        {/* Pricing & Live Product Rating */}
        <div className="flex items-center justify-between gap-2 mt-1">
          <div className="flex items-baseline gap-2">
            <span className="text-xs sm:text-sm font-medium text-black">
              {formatCLP(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[11px] text-surface-400 line-through font-light">
                {formatCLP(product.originalPrice)}
              </span>
            )}
          </div>

          {product.reviewsCount > 0 && product.rating > 0 && (
            <button
              type="button"
              onClick={() => setQuickViewProduct(product)}
              className="inline-flex items-center gap-1 text-[11px] text-black hover:opacity-65 transition flex-shrink-0"
              title={`${product.rating.toFixed(1)} de 5 (${product.reviewsCount} reseñas)`}
            >
              <Star className="w-3 h-3 fill-black text-black" strokeWidth={1.5} />
              <span className="font-medium">{product.rating.toFixed(1)}</span>
              <span className="text-surface-400 font-light">({product.reviewsCount})</span>
            </button>
          )}
        </div>

        {/* Swatches & Sizes Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
          <div className="flex items-center gap-1.5">
            {product.colors.map((color) => (
              <button
                key={color.name}
                type="button"
                onClick={() => setSelectedColor(color)}
                title={color.name}
                className={`w-3 h-3 rounded-full border border-surface-300 transition ${
                  selectedColor.name === color.name
                    ? 'ring-1 ring-black ring-offset-2'
                    : 'opacity-70 hover:opacity-100'
                }`}
                style={{ backgroundColor: color.hex }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1">
            {product.sizes.slice(0, 4).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                className={`text-[10px] px-1.5 py-0.5 transition ${
                  selectedSize === size
                    ? 'text-black font-medium underline underline-offset-4'
                    : 'text-surface-400 hover:text-black'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
