'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useSiteTexts } from '@/context/SiteTextsContext';

export function HeroBanner() {
  const t = useSiteTexts();
  const heroSrc = (t.heroImageUrl || '').trim();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [heroSrc]);

  const scrollToCatalog = (filter: string) => {
    window.dispatchEvent(
      new CustomEvent('hachiko:catalog-filter', { detail: { filter } })
    );
    const el = document.getElementById('catalogo');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const hasCustomImage = Boolean(heroSrc && !imgFailed);

  return (
    <section className="relative w-full max-w-full bg-[#0F0F0F] text-white overflow-hidden">
      {/* Background: Either owner's uploaded campaign photo OR pure minimalist architectural canvas */}
      {hasCustomImage ? (
        <div className="absolute inset-0 z-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={heroSrc}
            alt="HACHIKO — By Daniela Durán"
            loading="eager"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center brightness-[0.72]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/15" />
        </div>
      ) : (
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_35%,rgba(255,255,255,0.06),transparent_55%)]" />
          <div className="absolute right-[-6%] top-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[480px] sm:h-[480px] opacity-[0.04] pointer-events-none select-none">
            <Image
              src="/logo-icon-white.png"
              alt=""
              fill
              className="object-contain"
              aria-hidden="true"
            />
          </div>
        </div>
      )}

      <div
        className={`relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 flex flex-col justify-end ${
          hasCustomImage
            ? 'py-20 sm:py-28 lg:py-36 min-h-[65svh] sm:min-h-[75svh] lg:min-h-[82svh]'
            : 'py-16 sm:py-24 lg:py-28'
        }`}
      >
        <div className="max-w-xl">
          <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.24em] sm:tracking-[0.28em] text-white/70 font-normal mb-4 sm:mb-5">
            {t.heroTag}
          </p>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-serif font-light tracking-tight leading-[1.04] mb-5 sm:mb-6">
            {t.heroTitleLine1}
            <br />
            <span className="italic font-light text-white/95">{t.heroTitleLine2}</span>
          </h1>

          <p className="text-xs sm:text-sm text-white/75 font-light leading-relaxed mb-10 max-w-md">
            {t.heroSubtitle}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => scrollToCatalog('nuevos')}
              className="inline-flex items-center justify-center px-8 py-3.5 bg-white text-black text-[11px] uppercase tracking-[0.22em] font-medium hover:bg-surface-100 transition"
            >
              {t.heroPrimaryCta}
            </button>

            <button
              type="button"
              onClick={() => scrollToCatalog('todos')}
              className="inline-flex items-center justify-center px-8 py-3.5 bg-transparent text-white border border-white/45 text-[11px] uppercase tracking-[0.22em] font-medium hover:bg-white/10 transition"
            >
              {t.heroSecondaryCta}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
