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
        {/* Full uncropped main campaign image visible completely on entry */}
        <div className="relative w-full bg-[#0A0A0A] flex items-center justify-center overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={heroSrc}
            alt="HACHIKO — By Daniela Durán"
            loading="eager"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="w-full h-auto max-h-[82svh] object-contain mx-auto block"
          />
        </div>

        {/* Clean editorial text & CTA strip directly below so the photo is 100% unobstructed */}
        <div className="w-full bg-[#0F0F0F] border-t border-white/10">
          <div className="w-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              {t.heroTag && (
                <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-white/75 mb-2.5">
                  {t.heroTag}
                </p>
              )}

              {(t.heroTitleLine1 || t.heroTitleLine2) && (
                <h1 className="text-3xl sm:text-5xl font-serif font-medium tracking-tight leading-[1.06] mb-3 text-white">
                  {t.heroTitleLine1}{' '}
                  {t.heroTitleLine2 && (
                    <span className="italic font-medium text-white">{t.heroTitleLine2}</span>
                  )}
                </h1>
              )}

              {t.heroSubtitle && (
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-xl">
                  {t.heroSubtitle}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
              <button
                type="button"
                onClick={() => scrollToCatalog('nuevos')}
                className="inline-flex items-center justify-center px-8 py-3.5 bg-white text-black text-[11px] uppercase tracking-[0.22em] font-semibold hover:bg-surface-100 transition whitespace-nowrap"
              >
                {t.heroPrimaryCta || 'Nuevos ingresos'}
              </button>

              <button
                type="button"
                onClick={() => scrollToCatalog('todos')}
                className="inline-flex items-center justify-center px-8 py-3.5 bg-transparent text-white border border-white/60 text-[11px] uppercase tracking-[0.22em] font-semibold hover:bg-white/10 transition whitespace-nowrap"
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

          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => scrollToCatalog('nuevos')}
              className="inline-flex items-center justify-center px-8 py-3.5 bg-white text-black text-[11px] uppercase tracking-[0.22em] font-semibold hover:bg-surface-100 transition"
            >
              {t.heroPrimaryCta || 'Nuevos ingresos'}
            </button>

            <button
              type="button"
              onClick={() => scrollToCatalog('todos')}
              className="inline-flex items-center justify-center px-8 py-3.5 bg-transparent text-white border border-white/55 text-[11px] uppercase tracking-[0.22em] font-semibold hover:bg-white/10 transition"
            >
              {t.heroSecondaryCta || 'Ver tienda'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
