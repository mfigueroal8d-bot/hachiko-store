'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

interface BrandStoryProps {
  compact?: boolean;
}

export function BrandStory({ compact = true }: BrandStoryProps) {
  const t = useSiteTexts();
  const storySrc = (t.storyImageUrl || '').trim();
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [storySrc]);

  const hasStoryImage = Boolean(storySrc && !imgFailed);

  return (
    <section
      id="nosotros"
      className="w-full max-w-full py-16 sm:py-24 lg:py-28 bg-ivory border-y border-surface-200/80 scroll-mt-20 overflow-hidden"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Left: Editorial Founder Portrait OR Minimalist Stationery Monogram Card */}
          <div className="lg:col-span-5 w-full max-w-sm mx-auto lg:max-w-none">
            {hasStoryImage ? (
              <figure className="bg-white p-3 border border-surface-200 shadow-sm">
                <div className="relative aspect-[4/5] min-h-[340px] w-full overflow-hidden bg-surface-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={storySrc}
                    alt={t.storyPhotoCaption || 'Daniela Durán — HACHIKO'}
                    loading="eager"
                    decoding="async"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover object-center block"
                  />
                </div>
                {t.storyPhotoCaption && (
                  <figcaption className="pt-3 pb-1 text-center text-[11px] font-serif italic text-surface-500">
                    {t.storyPhotoCaption}
                  </figcaption>
                )}
              </figure>
            ) : (
              <div className="bg-white p-8 sm:p-12 border border-surface-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)] aspect-[4/5] flex flex-col justify-between">
                <div className="flex items-center justify-between border-b border-surface-200 pb-4">
                  <span className="text-[10px] uppercase tracking-[0.26em] text-surface-400">
                    {t.storySubtitle || 'Founder’s Note'}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-surface-400">
                    Chile
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 mb-7 opacity-90">
                    <Image
                      src="/logo-icon-black.png"
                      alt="Monograma Hachiko"
                      fill
                      className="object-contain"
                    />
                  </div>
                  <p className="font-serif italic text-xl sm:text-2xl text-black/85 font-light leading-relaxed max-w-xs">
                    &ldquo;{t.storyPhotoCaption || 'Hachiko — By Daniela Durán'}&rdquo;
                  </p>
                </div>

                <div className="border-t border-surface-200 pt-4 flex items-center justify-between text-[10px] uppercase tracking-[0.22em] text-surface-400">
                  <span>HACHIKO</span>
                  <span>BY DANIELA DURÁN</span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Editorial Founder's Note Letter */}
          <div className="lg:col-span-7">
            <div className="bg-white border border-surface-200/90 p-6 sm:p-10 lg:p-14 space-y-6">
              <div>
                <p className="text-[10px] uppercase tracking-[0.28em] text-surface-400 mb-3">
                  {t.storySubtitle || 'Founder’s Note'}
                </p>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-light text-black leading-[1.08]">
                  {t.storyTitleLine1}{' '}
                  <span className="italic font-light">{t.storyTitleLine2}</span>
                </h2>
              </div>

              <div className="w-10 h-px bg-surface-300" />

              <div className="space-y-4 text-sm text-surface-600 leading-[1.85] font-light">
                <p>{t.storyParagraph}</p>
                {t.storyParagraph2 && <p>{t.storyParagraph2}</p>}
              </div>

              <div className="pt-6 border-t border-surface-200/80 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                <div>
                  <div className="relative h-8 w-36 mb-2">
                    <Image
                      src="/logo-black.png"
                      alt="HACHIKO — By Daniela Durán"
                      fill
                      className="object-contain object-left"
                    />
                  </div>
                  <p className="text-xs font-serif italic text-surface-500">
                    {t.storySignature}
                  </p>
                </div>

                {compact && (
                  <Link
                    href="/nosotros"
                    className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-black hover:opacity-60 transition border-b border-black pb-1 self-start sm:self-end"
                  >
                    <span>Leer nuestra historia</span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
