'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Instagram, ArrowUpRight, Play } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { parseInstagramPostUrl, ParsedInstagramPost } from '@/lib/instagram';
import type { ResolvedInstagramPost } from '@/lib/instagram-media';

interface AutoPlayVideoProps {
  src: string;
  poster?: string;
  isActive: boolean;
  onError: () => void;
}

/**
 * Guaranteed silent looping autoplay video across Chrome, Safari, iOS & Android.
 * Explicitly assigns DOM `muted` / `defaultMuted` / `playsInline` properties
 * (working around React's muted hydration quirk) and triggers `.play()` on load
 * and whenever the card enters the viewport.
 */
function AutoPlayVideo({ src, poster, isActive, onError }: AutoPlayVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    el.defaultMuted = true;
    el.muted = true;
    el.playsInline = true;
    el.setAttribute('muted', '');
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');

    const tryPlay = () => {
      if (!el || !isActive) return;
      el.muted = true;
      const promise = el.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          // Autoplay silently retried on next viewport/canplay event
        });
      }
    };

    if (isActive) {
      tryPlay();
    } else {
      el.pause();
    }

    const onCanPlay = () => tryPlay();
    el.addEventListener('loadeddata', onCanPlay);
    el.addEventListener('canplay', onCanPlay);

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          if (entry.isIntersecting && isActive) {
            tryPlay();
          } else {
            el.pause();
          }
        },
        { threshold: 0.2 }
      );
      observer.observe(el);
    }

    return () => {
      el.removeEventListener('loadeddata', onCanPlay);
      el.removeEventListener('canplay', onCanPlay);
      observer?.disconnect();
    };
  }, [src, isActive]);

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      onError={onError}
      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
        isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
      }`}
    />
  );
}

interface VisualCardProps {
  post: ParsedInstagramPost;
  resolved?: ResolvedInstagramPost;
  isLoadingMedia: boolean;
  cardIndex: number;
}

function InstagramVisualCard({
  post,
  resolved,
  isLoadingMedia,
  cardIndex,
}: VisualCardProps) {
  const slides = useMemo(() => resolved?.slides || [], [resolved]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [failedSlides, setFailedSlides] = useState<Record<number, boolean>>({});

  // Reset slide index when post changes
  useEffect(() => {
    setActiveSlide(0);
    setFailedSlides({});
  }, [post.canonicalUrl]);

  // Automatic slideshow for multi-image / multi-media carousel posts
  useEffect(() => {
    if (slides.length <= 1 || isHovered) return;

    const current = slides[activeSlide];
    const duration = current?.kind === 'video' ? 6500 : 3200 + (cardIndex % 3) * 350;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, duration);

    return () => window.clearInterval(timer);
  }, [slides, activeSlide, isHovered, cardIndex]);

  const usableSlides = slides.filter((_, idx) => !failedSlides[idx]);
  const hasUsableVisual = usableSlides.length > 0;
  const isReel = post.type === 'reel' || post.type === 'tv' || Boolean(resolved?.isReel);
  const hasPlayableVideo = slides.some((s, idx) => s.kind === 'video' && !failedSlides[idx]);

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative w-full aspect-[4/5] bg-surface-100 overflow-hidden border border-surface-200/80"
    >
      {hasUsableVisual ? (
        <a
          href={post.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Ver publicación ${cardIndex + 1} en Instagram`}
          className="relative block w-full h-full overflow-hidden bg-black"
        >
          {/* Auto-cycling slides (images & auto-playing muted videos) */}
          {slides.map((slide, idx) => {
            if (failedSlides[idx]) return null;
            const isActive = idx === activeSlide || (slides.length === 1 && idx === 0);

            if (slide.kind === 'video') {
              return (
                <AutoPlayVideo
                  key={`${post.code}-vid-${idx}-${slide.mediaUrl}`}
                  src={slide.mediaUrl}
                  poster={slide.posterUrl}
                  isActive={isActive}
                  onError={() =>
                    setFailedSlides((prev) => ({ ...prev, [idx]: true }))
                  }
                />
              );
            }

            return (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                key={`${post.code}-img-${idx}`}
                src={slide.mediaUrl}
                alt={`Publicación ${cardIndex + 1} de Hachiko`}
                loading={cardIndex < 4 ? 'eager' : 'lazy'}
                decoding="async"
                onError={() =>
                  setFailedSlides((prev) => ({ ...prev, [idx]: true }))
                }
                className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
                  isActive
                    ? isReel && !hasPlayableVideo
                      ? 'opacity-100 animate-ig-kenburns z-10'
                      : 'opacity-100 scale-100 group-hover:scale-[1.04] z-10'
                    : 'opacity-0 scale-[1.02] z-0 pointer-events-none'
                }`}
              />
            );
          })}

          {/* Razor-thin story-style progress bars for multi-image carousels (zero text) */}
          {slides.length > 1 && (
            <div
              className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center gap-1 pointer-events-none"
              aria-hidden="true"
            >
              {slides.map((_, idx) => (
                <span
                  key={idx}
                  className={`h-[2px] flex-1 rounded-full transition-all duration-500 ${
                    idx === activeSlide
                      ? 'bg-white shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
                      : 'bg-white/40'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Minimal corner play indicator ONLY for Reels without direct video stream */}
          {isReel && !hasPlayableVideo && (
            <span
              className="absolute top-3 right-3 z-20 w-7 h-7 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center transition-transform duration-300 group-hover:scale-110"
              aria-hidden="true"
            >
              <Play className="w-3.5 h-3.5 fill-white ml-0.5" strokeWidth={1.5} />
            </span>
          )}

          {/* Subtle clean hover darkening (no text, no username, pure visual) */}
          <div className="absolute inset-0 z-10 bg-black/0 group-hover:bg-black/10 transition-colors duration-300 pointer-events-none" />
        </a>
      ) : isLoadingMedia ? (
        <div className="w-full h-full bg-surface-100 animate-pulse" />
      ) : (
        /* Graceful fallback: strictly cropped embed hiding Instagram's top header/username & bottom chrome */
        <div className="relative w-full h-full overflow-hidden bg-white">
          <iframe
            src={post.embedUrl}
            title={`Publicación ${cardIndex + 1} de Instagram`}
            loading="lazy"
            scrolling="no"
            allow="autoplay; encrypted-media"
            className="absolute left-0 -top-[58px] w-full h-[calc(100%+168px)] border-0 overflow-hidden block"
          />
          <a
            href={post.canonicalUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Abrir publicación ${cardIndex + 1} en Instagram`}
            className="absolute inset-0 z-10"
          />
        </div>
      )}
    </div>
  );
}

export function InstagramSection() {
  const t = useSiteTexts();
  const handle = t.instagramHandle || '@tiendahachiko.cl';
  const profileUrl = t.instagramUrl || 'https://www.instagram.com/tiendahachiko.cl/';

  const parsedPosts: ParsedInstagramPost[] = useMemo(
    () =>
      Array.isArray(t.instagramPosts)
        ? t.instagramPosts
            .map((u) => parseInstagramPostUrl(u))
            .filter((p): p is ParsedInstagramPost => Boolean(p))
            .slice(0, 8)
        : [],
    [t.instagramPosts]
  );

  const postsKey = useMemo(
    () =>
      `${parsedPosts.map((p) => p.canonicalUrl).join('|')}::${JSON.stringify(
        t.instagramPostVideos || {}
      )}`,
    [parsedPosts, t.instagramPostVideos]
  );

  const [resolvedMap, setResolvedMap] = useState<Record<string, ResolvedInstagramPost>>({});
  const [isLoadingMedia, setIsLoadingMedia] = useState(true);

  useEffect(() => {
    if (parsedPosts.length === 0) {
      setResolvedMap({});
      setIsLoadingMedia(false);
      return;
    }

    let cancelled = false;
    setIsLoadingMedia(true);

    fetch(`/api/instagram/posts?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const map: Record<string, ResolvedInstagramPost> = {};
        if (Array.isArray(data?.posts)) {
          for (const item of data.posts as ResolvedInstagramPost[]) {
            if (item?.canonicalUrl) {
              map[item.canonicalUrl] = item;
            }
          }
        }
        setResolvedMap(map);
      })
      .catch(() => {
        if (!cancelled) setResolvedMap({});
      })
      .finally(() => {
        if (!cancelled) setIsLoadingMedia(false);
      });

    return () => {
      cancelled = true;
    };
  }, [postsKey, parsedPosts.length]);

  return (
    <section
      id="instagram"
      className="w-full max-w-full py-16 sm:py-24 bg-ivory border-t border-surface-200/80 scroll-mt-20 overflow-x-clip"
    >
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10 min-w-0">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.26em] text-black font-semibold mb-2">
              <Instagram className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={1.75} />
              <span className="truncate">{handle}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-serif font-normal text-black">
              Conecta en Instagram
            </h2>
            <p className="text-xs sm:text-sm text-black/80 mt-2 font-normal max-w-md">
              Lanzamientos, nuevos ingresos y cómo combinar tus prendas Hachiko cada día.
            </p>
          </div>

          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-black text-white hover:bg-surface-800 text-[11px] uppercase tracking-[0.2em] font-semibold transition self-start sm:self-end flex-shrink-0 whitespace-nowrap"
          >
            <span>Seguir a {handle}</span>
            <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
          </a>
        </div>

        {/* Pure-visual grid of up to 8 Instagram Post / Reel URLs — zero usernames/tags, auto-playing carousels & videos */}
        {parsedPosts.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full min-w-0">
            {parsedPosts.map((post, idx) => (
              <InstagramVisualCard
                key={post.canonicalUrl}
                post={post}
                resolved={resolvedMap[post.canonicalUrl]}
                isLoadingMedia={isLoadingMedia}
                cardIndex={idx}
              />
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
                  <p className="text-[10px] uppercase tracking-[0.24em] text-black/70 font-semibold">
                    Comunidad oficial
                  </p>
                  <p className="text-lg sm:text-xl font-serif font-normal text-black mt-0.5 truncate">
                    {handle}
                  </p>
                  <p className="text-xs text-black/75 font-normal mt-0.5">
                    Descubre los últimos ingresos, reels y looks en vivo en nuestro perfil oficial.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-black font-semibold border-b border-black pb-0.5 group-hover:opacity-60 transition flex-shrink-0">
                <span>Abrir Instagram</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </span>
            </div>
          </a>
        )}
      </div>
    </section>
  );
}
