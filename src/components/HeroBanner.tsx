'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function HeroBanner() {
  return (
    <div className="relative bg-black text-white overflow-hidden">
      {/* Background Editorial Image */}
      <div className="absolute inset-0 z-0">
        <div
          className="w-full h-full bg-cover bg-center filter grayscale-[30%] brightness-[0.65] scale-105 transition-transform duration-1000 ease-out"
          style={{
            backgroundImage:
              'url("https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1800&auto=format&fit=crop&q=85")',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 sm:py-36 lg:py-44 min-h-[85vh] flex flex-col justify-end">
        <div className="max-w-2xl">
          {/* Ultra Minimalist Editorial Collection Tag (No clunky box) */}
          <p className="text-xs uppercase tracking-[0.25em] text-surface-300 font-semibold mb-4">
            Colección 2026 — By Daniela Durán
          </p>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-serif font-light tracking-tight leading-[1.05] mb-6">
            Statement Wear, <br />
            <span className="italic font-normal">Hecho en Chile.</span>
          </h1>

          <p className="text-sm sm:text-base text-surface-200 font-light leading-relaxed mb-8 max-w-lg">
            Prendas de autor diseñadas para empoderar tu silueta con elegancia atemporal.
            Corsets estructurados, vestidos drapeados y calzado en 100% cuero legítimo.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <Link
              href="#catalogo"
              className="inline-flex items-center justify-center px-8 py-4 bg-white text-black font-bold text-xs uppercase tracking-widest hover:bg-surface-100 transition-all duration-200 group shadow-lg"
            >
              <span>Ver Colección</span>
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="#tops-corsets"
              className="inline-flex items-center justify-center px-8 py-4 bg-transparent text-white border border-white/40 font-bold text-xs uppercase tracking-widest hover:bg-white/10 backdrop-blur-sm transition-all duration-200"
            >
              <span>Tops & Corsets</span>
            </Link>
          </div>

          {/* Social Proof Mini Bar */}
          <div className="mt-12 pt-6 border-t border-white/15 flex items-center gap-6 text-xs text-surface-300">
            <div>
              <span className="font-bold text-white text-base">★ 4.9/5</span>
              <p className="text-[11px] text-surface-400">+1,730 clientas en Chile</p>
            </div>
            <div className="h-6 w-px bg-white/20" />
            <div>
              <span className="font-bold text-white text-base">100% Cuero</span>
              <p className="text-[11px] text-surface-400">Y confección ética local</p>
            </div>
            <div className="h-6 w-px bg-white/20" />
            <div>
              <span className="font-bold text-white text-base">Mercado Pago</span>
              <p className="text-[11px] text-surface-400">Hasta 6 cuotas sin interés</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
