'use client';

import React from 'react';
import Image from 'next/image';
import { OUTFIT_INSPOS } from '@/data/reviews';
import { PRODUCTS } from '@/data/products';
import { useCart } from '@/context/CartContext';
import { formatCLP } from '@/lib/formatters';
import { ArrowRight, Instagram } from 'lucide-react';

export function OutfitInspo() {
  const { setQuickViewProduct } = useCart();

  const handleOpenProduct = (productId: string) => {
    const prod = PRODUCTS.find((p) => p.id === productId);
    if (prod) {
      setQuickViewProduct(prod);
    }
  };

  return (
    <section id="outfit-inspo" className="py-20 sm:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-red-600 mb-2">
              <Instagram className="w-4 h-4" />
              <span>@hachiko.cl</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif text-black font-light">
              Shop The Look
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-surface-500 max-w-md mt-2 md:mt-0 font-normal leading-relaxed">
            Descubre cómo nuestras clientas combinan sus piezas favoritas. Toca la etiqueta para ver la prenda en detalle.
          </p>
        </div>

        {/* Inspo Grid - Soft rounded cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {OUTFIT_INSPOS.map((item) => (
            <div
              key={item.id}
              className="group relative aspect-[3/4] bg-surface-100 overflow-hidden rounded-3xl shadow-sm hover:shadow-lg transition-all duration-500"
            >
              <Image
                src={item.image}
                alt={item.title}
                fill
                className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-75 group-hover:opacity-90 transition-opacity" />

              <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full text-[10px] text-white font-semibold">
                {item.author}
              </div>

              {/* Tag Pill Overlay - Soft floating pill */}
              <div className="absolute inset-x-4 bottom-4">
                <button
                  onClick={() => handleOpenProduct(item.taggedProduct.productId)}
                  className="w-full bg-white/95 backdrop-blur-md p-3 rounded-2xl shadow-xl hover:bg-white transition flex items-center justify-between text-left group/btn"
                >
                  <div className="flex-1 pr-2">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-black line-clamp-1">
                      {item.taggedProduct.name}
                    </span>
                    <span className="text-xs font-bold text-red-600">
                      {formatCLP(item.taggedProduct.price)}
                    </span>
                  </div>
                  <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center group-hover/btn:bg-red-600 transition-colors flex-shrink-0">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
