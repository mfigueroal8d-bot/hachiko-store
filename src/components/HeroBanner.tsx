'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { MarqueeBanner } from '@/components/MarqueeBanner';

export function HeroBanner() {
  const t = useSiteTexts();
  const desktopSrc = (t.heroImageUrl || '').trim();
  const mobileSrc = (t.heroMobileImageUrl || '').trim();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [desktopSrc, mobileSrc]);

  const scrollToCatalog = (filter: string) => {
    window.dispatchEvent(
      new CustomEvent('hachiko:catalog-filter', { detail: { filter } })
    );
    const el = document.getElementById('catalogo');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const hasCustomImage = Boolean((desktopSrc || mobileSrc) && !imgFailed);

  return (
    <div className="w-full max-w-full overflow-x-clip">
      <section className="relative w-full max-w-full h-[calc(100svh-70px)] min-h-[500px] sm:min-h-[560px] bg-[#141414] text-white overflow-hidden">
        {hasCustomImage ? (
          <>
            {/* Full-bleed responsive campaign photo (supports dedicated vertical mobile photo + wide desktop photo like kadenkas.com) */}
            <picture className="absolute inset-0 w-full h-full block">
              {mobileSrc && (
                <source media="(max-width: 767px)" srcSet={mobileSrc} />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={desktopSrc || mobileSrc}
                alt="HACHIKO — By Daniela Durán"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-[50%_18%] md:object-[50%_20%] block"
              />
            </picture>

            {/* Subtle top scrim so transparent white header logo & icons remain razor-sharp over bright photos */}
            <div
              className="absolute inset-x-0 top-0 h-28 sm:h-36 bg-gradient-to-b from-black/45 via-black/18 to-transparent pointer-events-none z-10"
              aria-hidden="true"
            />

            {/* Soft bottom editorial scrim so white title & buttons pop without darkening the center of the photo */}
            <div
              className="absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-black/65 via-black/25 to-transparent pointer-events-none z-10"
              aria-hidden="true"
            />
          </>
        ) : (
          /* Minimalist dark fallback when no hero image is uploaded */
          <div className="absolute inset-0 z-0 overflow-hidden bg-[#0F0F0F]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_35%,rgba(255,255,255,0.06),transparent_55%)]" />
            <div className="absolute right-[-6%] top-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[480px] sm:h-[480px] opacity-[0.05] pointer-events-none select-none">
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

        {/* Kadenkas-style bottom-left editorial overlay: Eyebrow + Title + 2 crisp rectangular side-by-side CTAs */}
        <div className="relative z-20 w-full h-full flex flex-col justify-end">
          <div className="w-full max-w-[1440px] mx-auto px-4 pb-6 sm:px-8 sm:pb-10 lg:px-12 lg:pb-12">
            <div className="max-w-xl">
              {t.heroTag && (
                <p className="text-[11px] sm:text-[13px] uppercase tracking-[0.22em] text-white/95 font-medium mb-1.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.35)]">
                  {t.heroTag}
                </p>
              )}

              {(t.heroTitleLine1 || t.heroTitleLine2) && (
                <h1 className="text-[28px] sm:text-[40px] lg:text-[46px] font-serif font-medium uppercase tracking-[0.03em] leading-[1.04] text-white mb-4 sm:mb-5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.3)]">
                  {t.heroTitleLine1}{' '}
                  {t.heroTitleLine2 && (
                    <span className="italic font-medium text-white">{t.heroTitleLine2}</span>
                  )}
                </h1>
              )}

              <div className="grid grid-cols-2 sm:inline-flex gap-2.5 sm:gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => scrollToCatalog('nuevos')}
                  className="inline-flex items-center justify-center px-4 sm:px-8 py-3.5 bg-[#F3F1EC] hover:bg-white text-[#1A1A1A] text-[10px] sm:text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.2em] font-semibold transition whitespace-nowrap shadow-[0_2px_12px_rgba(0,0,0,0.18)]"
                >
                  {t.heroPrimaryCta || 'Nuevos ingresos'}
                </button>

                <button
                  type="button"
                  onClick={() => scrollToCatalog('todos')}
                  className="inline-flex items-center justify-center px-4 sm:px-8 py-3.5 bg-[#F3F1EC] hover:bg-white text-[#1A1A1A] text-[10px] sm:text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.2em] font-semibold transition whitespace-nowrap shadow-[0_2px_12px_rgba(0,0,0,0.18)]"
                >
                  {t.heroSecondaryCta || 'Ver tienda'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sleek marquee strip anchored right at the bottom edge of the first screen */}
      <MarqueeBanner />
    </div>
  );
}
