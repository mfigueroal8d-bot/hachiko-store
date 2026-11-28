'use client';

import React from 'react';
import Image from 'next/image';
import { Heart, Feather } from 'lucide-react';

export function BrandStory() {
  return (
    <section id="nosotros" className="py-24 sm:py-32 bg-black text-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          {/* Brand Image - Soft rounded without harsh borders */}
          <div className="relative aspect-[4/5] w-full rounded-3xl overflow-hidden shadow-2xl">
            <Image
              src="https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=1200&auto=format&fit=crop&q=80"
              alt="Taller de confección Hachiko"
              fill
              className="object-cover filter grayscale contrast-125 hover:grayscale-0 transition-all duration-1000"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 p-4">
              <p className="text-sm font-serif text-white/95 leading-snug">
                Prendas creadas a mano por artesanas chilenas con amor y dedicación.
              </p>
            </div>
          </div>

          {/* Text Story - Human, warm, borderless */}
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl sm:text-5xl font-serif font-light leading-tight">
                ¿Qué es Hachiko? <br />
                <span className="italic font-normal text-surface-200">
                  Moda de autor hecha para ti.
                </span>
              </h2>
            </div>

            <p className="text-sm sm:text-base text-surface-300 leading-relaxed font-light">
              Nacimos para desafiar la producción masiva creando piezas únicas que celebran tu figura
              y te hacen sentir segura y radiante. Cada corset estructurado, vestido drapeado y calzado
              en cuero legítimo es ideado y confeccionado en Chile con la más alta dedicación.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-full bg-surface-900 text-white flex-shrink-0">
                  <Feather className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white">Diseño Exclusivo</h4>
                  <p className="text-xs text-surface-400 mt-1 font-light leading-relaxed">Colecciones de edición limitada creadas por Daniela Durán.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-full bg-surface-900 text-white flex-shrink-0">
                  <Heart className="w-4 h-4 text-red-500" />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white">Confección Local</h4>
                  <p className="text-xs text-surface-400 mt-1 font-light leading-relaxed">Promovemos el trabajo digno y el talento manufacturero chileno.</p>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-surface-900/80">
              <div className="relative h-14 w-48 filter invert opacity-90">
                <Image src="/logo-white.png" alt="HACHIKO Firma" fill className="object-contain" />
              </div>
              <p className="text-xs text-surface-400 mt-2 font-serif italic">
                Daniela Durán — Directora Creativa & Fundadora
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
