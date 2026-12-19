'use client';

import React from 'react';
import Image from 'next/image';
import { Instagram, ArrowUpRight } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

export function InstagramSection() {
  const t = useSiteTexts();
  const handle = t.instagramHandle || '@tiendahachiko.cl';
  const url = t.instagramUrl || 'https://www.instagram.com/tiendahachiko.cl/';
  const images = Array.isArray(t.instagramImages) ? t.instagramImages.filter(Boolean) : [];

  return (
    <section className="w-full max-w-full py-16 sm:py-24 bg-ivory border-t border-surface-200/80 overflow-hidden">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.26em] text-surface-500 mb-2">
              <Instagram className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{handle}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif font-light text-black">
              Conecta en Instagram
            </h2>
            <p className="text-xs sm:text-sm text-surface-500 mt-2 font-light max-w-md">
              Lanzamientos, nuevos ingresos y cómo combinar tus prendas Hachiko cada día.
            </p>
          </div>

          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-black text-white hover:bg-surface-800 text-[11px] uppercase tracking-[0.2em] font-medium transition self-start sm:self-end"
          >
            <span>Seguir a {handle}</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </a>
        </div>

        {/* Real uploaded Instagram photos (only shown when Dani uploads real images in /admin) */}
        {images.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {images.slice(0, 8).map((imgUrl, idx) => (
              <a
                key={`${imgUrl}-${idx}`}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative aspect-square bg-surface-100 overflow-hidden block"
              >
                <Image
                  src={imgUrl}
                  alt={`Hachiko en Instagram ${idx + 1}`}
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover object-center group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition flex items-center justify-center">
                  <Instagram
                    className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition"
                    strokeWidth={1.5}
                  />
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
