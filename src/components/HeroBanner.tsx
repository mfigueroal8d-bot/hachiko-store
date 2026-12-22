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

  if (hasCustomImage) {
    return (
      <section className="relative w-full max-w-full bg-[#0A0A0A] text-white overflow-x-clip">
        {/* Full uncropped campaign photo sized so BOTH the complete image AND the CTA buttons fit 100% on initial viewport across mobile, tablet, laptop & desktop */}
        <div className="relative w-full bg-[#0A0A0A] flex items-center justify-center overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={heroSrc}
            alt="HACHIKO — By Daniela Durán"
            loading="eager"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-auto max-h-[calc(100svh-245px)] sm:max-h-[calc(100svh-232px)] lg:max-h-[calc(100svh-214px)] object-contain mx-auto block"
          />
        </div>

        {/* Compact editorial bar directly below: zero text overlapping the photo, always visible on load */}
        <div className="w-full bg-[#0F0F0F] border-t border-white/10">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4 lg:py-5 flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-6">
            <div className="min-w-0 max-w-2xl">
              {t.heroTag && (
                <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.24em] text-white/75 mb-1">
                  {t.heroTag}
                </p>
              )}

              {(t.heroTitleLine1 || t.heroTitleLine2) && (
                <h1 className="text-xl sm:text-3xl lg:text-[2.1rem] font-serif font-semibold tracking-tight leading-[1.08] text-white">
                  {t.heroTitleLine1}{' '}
                  {t.heroTitleLine2 && (
                    <span className="italic font-semibold text-white">{t.heroTitleLine2}</span>
                  )}
                </h1>
              )}

              {t.heroSubtitle && (
                <p className="hidden sm:block text-xs text-white/80 leading-snug mt-1 max-w-xl line-clamp-2">
                  {t.heroSubtitle}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2.5 sm:gap-3 flex-shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => scrollToCatalog('nuevos')}
                className="inline-flex items-center justify-center px-3.5 sm:px-7 py-2.5 sm:py-3 bg-white text-black text-[10px] sm:text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.22em] font-semibold hover:bg-surface-100 transition whitespace-nowrap"
              >
                {t.heroPrimaryCta || 'Nuevos ingresos'}
              </button>

              <button
                type="button"
                onClick={() => scrollToCatalog('todos')}
                className="inline-flex items-center justify-center px-3.5 sm:px-7 py-2.5 sm:py-3 bg-transparent text-white border border-white/65 text-[10px] sm:text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.22em] font-semibold hover:bg-white/10 transition whitespace-nowrap"
              >
                {t.heroSecondaryCta || 'Ver tienda'}
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative w-full max-w-full bg-[#0F0F0F] text-white overflow-hidden">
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

      <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 flex flex-col justify-end py-16 sm:py-24 lg:py-28">
        <div className="max-w-xl">
          {t.heroTag && (
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.24em] sm:tracking-[0.28em] text-white/75 mb-4 sm:mb-5">
              {t.heroTag}
            </p>
          )}

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-serif font-medium tracking-tight leading-[1.04] mb-5 sm:mb-6">
            {t.heroTitleLine1}
            <br />
            <span className="italic font-medium text-white">{t.heroTitleLine2}</span>
          </h1>

          {t.heroSubtitle && (
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed mb-10 max-w-md">
              {t.heroSubtitle}
            </p>
          )}

          <div className="grid grid-cols-2 sm:flex sm:flex-row gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => scrollToCatalog('nuevos')}
              className="inline-flex items-center justify-center px-5 sm:px-8 py-3.5 bg-white text-black text-[10px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.22em] font-semibold hover:bg-surface-100 transition whitespace-nowrap"
            >
              {t.heroPrimaryCta || 'Nuevos ingresos'}
            </button>

            <button
              type="button"
              onClick={() => scrollToCatalog('todos')}
              className="inline-flex items-center justify-center px-5 sm:px-8 py-3.5 bg-transparent text-white border border-white/55 text-[10px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.22em] font-semibold hover:bg-white/10 transition whitespace-nowrap"
            >
              {t.heroSecondaryCta || 'Ver tienda'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
