'use client';

import React from 'react';
import { Instagram, ArrowUpRight, Play } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { parseInstagramPostUrl, ParsedInstagramPost } from '@/lib/instagram';

export function InstagramSection() {
  const t = useSiteTexts();
  const handle = t.instagramHandle || '@tiendahachiko.cl';
  const profileUrl = t.instagramUrl || 'https://www.instagram.com/tiendahachiko.cl/';

  const parsedPosts: ParsedInstagramPost[] = Array.isArray(t.instagramPosts)
    ? t.instagramPosts
        .map((u) => parseInstagramPostUrl(u))
        .filter((p): p is ParsedInstagramPost => Boolean(p))
        .slice(0, 8)
    : [];

  return (
    <section
      id="instagram"
      className="w-full max-w-full py-16 sm:py-24 bg-ivory border-t border-surface-200/80 scroll-mt-20 overflow-x-clip"
    >
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10 min-w-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.26em] text-surface-500 mb-2">
              <Instagram className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={1.5} />
              <span className="truncate">{handle}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif font-light text-black">
              Conecta en Instagram
            </h2>
            <p className="text-xs sm:text-sm text-surface-500 mt-2 font-light max-w-md">
              Lanzamientos, nuevos ingresos y cómo combinar tus prendas Hachiko cada día.
            </p>
          </div>

          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-black text-white hover:bg-surface-800 text-[11px] uppercase tracking-[0.2em] font-medium transition self-start sm:self-end flex-shrink-0 whitespace-nowrap"
          >
            <span>Seguir a {handle}</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </a>
        </div>

        {/* Ordered Grid of up to 8 Instagram Post / Reel URLs — strictly clipped, zero overflow */}
        {parsedPosts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full min-w-0">
            {parsedPosts.map((post, idx) => (
              <div
                key={post.canonicalUrl}
                className="bg-white border border-surface-200 flex flex-col overflow-hidden min-w-0 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
              >
                <div className="relative w-full h-[380px] sm:h-[360px] bg-white overflow-hidden">
                  <iframe
                    src={post.embedUrl}
                    title={`Publicación ${idx + 1} de ${handle}`}
                    loading="lazy"
                    scrolling="no"
                    allow="encrypted-media"
                    className="w-full h-full border-0 overflow-hidden block"
                  />
                </div>
                <a
                  href={post.canonicalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 border-t border-surface-200 bg-white hover:bg-black hover:text-white text-black text-[10px] uppercase tracking-[0.18em] font-medium transition flex items-center justify-between gap-2"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    {post.type === 'reel' ? (
                      <Play className="w-3 h-3 flex-shrink-0" strokeWidth={1.75} />
                    ) : (
                      <Instagram className="w-3 h-3 flex-shrink-0" strokeWidth={1.5} />
                    )}
                    <span className="truncate">
                      {post.type === 'reel' ? 'Ver Reel' : 'Ver en Instagram'}
                    </span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={1.5} />
                </a>
              </div>
            ))}
          </div>
        ) : (
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group block w-full bg-white border border-surface-200 hover:border-black p-6 sm:p-10 transition overflow-hidden"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 min-w-0">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 bg-black text-white flex items-center justify-center flex-shrink-0">
                  <Instagram className="w-5 h-5" strokeWidth={1.5} />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-surface-400">
                    Comunidad oficial
                  </p>
                  <p className="text-lg sm:text-xl font-serif font-light text-black mt-0.5 truncate">
                    {handle}
                  </p>
                  <p className="text-xs text-surface-500 font-light mt-0.5">
                    Descubre los últimos ingresos, reels y looks en vivo en nuestro perfil oficial.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-black border-b border-black pb-0.5 group-hover:opacity-60 transition flex-shrink-0">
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
