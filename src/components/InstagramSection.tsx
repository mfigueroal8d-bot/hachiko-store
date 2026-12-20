'use client';

import React from 'react';
import { Instagram, ArrowUpRight, Play } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { parseInstagramPostUrl, ParsedInstagramPost } from '@/lib/instagram';

export function InstagramSection() {
  const t = useSiteTexts();
  const handle = t.instagramHandle || '@tiendahachiko.cl';
  const url = t.instagramUrl || 'https://www.instagram.com/tiendahachiko.cl/';
  const images = Array.isArray(t.instagramImages)
    ? t.instagramImages.map((u) => (u || '').trim()).filter(Boolean)
    : [];
  const parsedPosts: ParsedInstagramPost[] = Array.isArray(t.instagramPosts)
    ? t.instagramPosts
        .map((u) => parseInstagramPostUrl(u))
        .filter((p): p is ParsedInstagramPost => Boolean(p))
        .slice(0, 6)
    : [];

  return (
    <section
      id="instagram"
      className="w-full max-w-full py-16 sm:py-24 bg-ivory border-t border-surface-200/80 scroll-mt-20 overflow-hidden"
    >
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

        {/* 1. Connected Live Instagram Posts / Reels (official Instagram embeds) */}
        {parsedPosts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {parsedPosts.map((post) => (
              <div
                key={post.canonicalUrl}
                className="bg-white border border-surface-200 flex flex-col overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
              >
                <div className="relative w-full h-[460px] bg-white overflow-hidden">
                  <iframe
                    src={post.embedUrl}
                    title={`Publicación de ${handle} (${post.code})`}
                    loading="lazy"
                    allowTransparency
                    allow="encrypted-media"
                    className="w-full h-full border-0"
                  />
                </div>
                <a
                  href={post.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3 border-t border-surface-200 bg-white hover:bg-black hover:text-white text-black text-[10px] uppercase tracking-[0.2em] font-medium transition flex items-center justify-between"
                >
                  <span className="inline-flex items-center gap-1.5">
                    {post.type === 'reel' ? (
                      <Play className="w-3 h-3" strokeWidth={1.75} />
                    ) : (
                      <Instagram className="w-3 h-3" strokeWidth={1.5} />
                    )}
                    <span>{post.type === 'reel' ? 'Ver Reel en Instagram' : 'Ver post en Instagram'}</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </a>
              </div>
            ))}
          </div>
        )}

        {/* 2. Real Uploaded Instagram Photos Gallery */}
        {images.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {images.slice(0, 8).map((imgUrl, idx) => (
              <a
                key={`${imgUrl}-${idx}`}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative aspect-square bg-surface-100 border border-surface-200 overflow-hidden block"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imgUrl}
                  alt={`Hachiko en Instagram ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 block"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition flex items-center justify-center">
                  <Instagram
                    className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition"
                    strokeWidth={1.5}
                  />
                </div>
              </a>
            ))}
          </div>
        )}

        {/* 3. Minimalist Editorial Card when no posts/photos added yet */}
        {parsedPosts.length === 0 && images.length === 0 && (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="group block bg-white border border-surface-200 hover:border-black p-8 sm:p-10 transition"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-black text-white flex items-center justify-center flex-shrink-0">
                  <Instagram className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-surface-400">
                    Comunidad oficial
                  </p>
                  <p className="text-lg sm:text-xl font-serif font-light text-black mt-0.5">
                    {handle}
                  </p>
                  <p className="text-xs text-surface-500 font-light mt-0.5">
                    Descubre los últimos ingresos, reels y looks en vivo en nuestro perfil oficial.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-black border-b border-black pb-0.5 group-hover:opacity-60 transition">
                <span>Abrir Instagram</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </span>
            </div>
          </a>
        )}
      </div>
    </section>
  );
}
