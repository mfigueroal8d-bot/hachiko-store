'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Product } from '@/types';
import { formatCLP, getInstallments } from '@/lib/formatters';
import { useCart } from '@/context/CartContext';
import { Eye, ShoppingBag } from 'lucide-react';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem, setQuickViewProduct } = useCart();
  const [selectedColor, setSelectedColor] = useState(product.colors[0]);
  const [selectedSize, setSelectedSize] = useState(product.sizes[0]);
  const [isHovered, setIsHovered] = useState(false);

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const installmentInfo = getInstallments(product.price, 3);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addItem(product, selectedSize, selectedColor, 1);
  };

  return (
    <div
      className="group flex flex-col bg-transparent transition duration-300 relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Product Image Container with Soft Humanized Radius */}
      <div
        onClick={() => setQuickViewProduct(product)}
        className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-surface-100 cursor-pointer shadow-sm group-hover:shadow-md transition-shadow duration-300"
      >
        {/* Main image */}
        <Image
          src={product.images[0]}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className={`object-cover object-center transition-all duration-700 ${
            isHovered && product.images[1] ? 'opacity-0 scale-105' : 'opacity-100 scale-100'
          }`}
        />

        {/* Secondary image on hover */}
        {product.images[1] && (
          <Image
            src={product.images[1]}
            alt={`${product.name} - detalle`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={`object-cover object-center transition-all duration-700 absolute inset-0 ${
              isHovered ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
            }`}
          />
        )}

        {/* Soft Organic Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {discountPercent > 0 && (
            <span className="bg-red-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow">
              -{discountPercent}%
            </span>
          )}
          {product.isBestSeller && (
            <span className="bg-black/90 backdrop-blur-sm text-white text-[9px] font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow">
              Favorito
            </span>
          )}
        </div>

        {/* Floating Quick Action Overlay */}
        <div className="absolute inset-x-3 bottom-3 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setQuickViewProduct(product);
            }}
            className="flex-1 bg-white/95 backdrop-blur-md text-black py-2.5 px-3 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-black hover:text-white transition shadow-lg flex items-center justify-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Ver Prenda</span>
          </button>
          <button
            onClick={handleQuickAdd}
            aria-label="Agregar a la bolsa"
            className="bg-black text-white p-2.5 rounded-full hover:bg-red-600 transition shadow-lg flex items-center justify-center"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Product Details */}
      <div className="pt-3.5 pb-2 flex flex-col flex-1">
        {/* Soft Color dots */}
        <div className="flex items-center gap-1.5 mb-1.5">
          {product.colors.map((color) => (
            <button
              key={color.name}
              onClick={() => setSelectedColor(color)}
              title={color.name}
              className={`w-3.5 h-3.5 rounded-full transition-all ${
                selectedColor.name === color.name
                  ? 'ring-2 ring-black ring-offset-2 scale-110'
                  : 'hover:scale-105 opacity-80 hover:opacity-100'
              }`}
              style={{ backgroundColor: color.hex }}
            />
          ))}
          <span className="text-[10px] text-surface-400 ml-1 capitalize font-normal">
            {selectedColor.name}
          </span>
        </div>

        {/* Title */}
        <h3
          onClick={() => setQuickViewProduct(product)}
          className="text-xs sm:text-sm font-semibold tracking-wide uppercase text-black hover:text-red-600 cursor-pointer transition line-clamp-1"
        >
          {product.name}
        </h3>

        {/* Pricing */}
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-sm sm:text-base font-bold text-black">
            {formatCLP(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-xs text-surface-400 line-through font-normal">
              {formatCLP(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Installments Note */}
        <p className="text-[11px] text-surface-500 mt-0.5">
          3 cuotas de <strong className="text-black font-semibold">{formatCLP(installmentInfo.amount)}</strong> sin interés
        </p>

        {/* Size Pills (Soft rounded pills without clunky gray borders) */}
        <div className="flex items-center gap-1.5 mt-2.5">
          {product.sizes.map((size) => (
            <button
              key={size}
              onClick={() => setSelectedSize(size)}
              className={`text-[10px] px-2 py-0.5 rounded-full font-semibold transition ${
                selectedSize === size
                  ? 'bg-black text-white'
                  : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
