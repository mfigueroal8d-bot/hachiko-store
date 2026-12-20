'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Instagram, ArrowUpRight, Play } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

interface FeedPost {
  id: string;
  imageUrl: string;
  permalink: string;
  caption?: string;
  isVideo?: boolean;
}

export function InstagramSection() {
  const t = useSiteTexts();
  const handle = t.instagramHandle || '@tiendahachiko.cl';
  const profileUrl = t.instagramUrl || 'https://www.instagram.com/tiendahachiko.cl/';

  const manualFallback = useMemo<FeedPost[]>(() => {
    const imgs = Array.isArray(t.instagramImages)
      ? t.instagramImages
          .map((u) => (typeof u === 'string' ? u.trim() : ''))
          .filter(Boolean)
          .slice(0, 8)
      : [];
    const links =
      t.instagramImageLinks && typeof t.instagramImageLinks === 'object'
        ? t.instagramImageLinks
        : {};
    return imgs.map((imgUrl, idx) => ({
      id: `manual-${idx}-${imgUrl.slice(-10)}`,
      imageUrl: imgUrl,
      permalink: links[imgUrl] || profileUrl,
    }));
  }, [t.instagramImages, t.instagramImageLinks, profileUrl]);

  const [livePosts, setLivePosts] = useState<FeedPost[] | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/instagram')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.posts) && data.posts.length > 0) {
          setLivePosts(data.posts.slice(0, 8));
        } else {
          setLivePosts([]);
        }
      })
      .catch(() => {
        // Keep manual fallback silently
      });
    return () => {
      active = false;
    };
  }, [t.instagramFeedUrl, t.instagramImages]);

  const posts =
    livePosts && livePosts.length > 0 ? livePosts : manualFallback;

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

        {/* Editorial 8-Post Instagram Grid (2x4 mobile, 4x2 desktop) — exact order, strict aspect-square, zero overflow */}
        {posts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 w-full min-w-0">
            {posts.slice(0, 8).map((post, idx) => (
              <a
                key={post.id}
                href={post.permalink || profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Ver publicación ${idx + 1} de ${handle} en Instagram`}
                className="group relative w-full aspect-square bg-white border border-surface-200 overflow-hidden block min-w-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.imageUrl}
                  alt={post.caption || `${handle} — Publicación ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 block"
                />
                {post.isVideo && (
                  <span
                    className="absolute top-2.5 right-2.5 w-6 h-6 bg-black/65 text-white flex items-center justify-center backdrop-blur-[2px]"
                    aria-hidden="true"
                  >
                    <Play className="w-3 h-3 fill-white" strokeWidth={1.5} />
                  </span>
                )}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors duration-300 flex flex-col items-center justify-center gap-1.5 px-3 text-center">
                  <Instagram
                    className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    strokeWidth={1.5}
                  />
                  <span className="text-[9px] uppercase tracking-[0.22em] text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 font-medium">
                    {post.isVideo ? 'Ver Reel' : 'Ver post'}
                  </span>
                </div>
              </a>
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
