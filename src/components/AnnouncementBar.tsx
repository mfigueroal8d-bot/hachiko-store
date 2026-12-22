'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

export function AnnouncementBar() {
  const { announcements } = useSiteTexts();
  const [current, setCurrent] = useState(0);

  const list =
    announcements.length > 0
      ? announcements
      : ['10% DE DESCUENTO EN TU PRIMERA COMPRA'];

  useEffect(() => {
    setCurrent(0);
  }, [list.length]);

  useEffect(() => {
    if (list.length <= 1) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % list.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [list.length]);

  const safeIndex = current % list.length;
  const prev = () => setCurrent((c) => (c === 0 ? list.length - 1 : c - 1));
  const next = () => setCurrent((c) => (c + 1) % list.length);

  return (
    <div className="w-full max-w-full h-8 bg-white text-black border-b border-surface-200/80 text-[10px] sm:text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.2em] px-3 sm:px-5 relative z-50 select-none font-semibold flex items-center overflow-hidden">
      <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-2">
        <button
          onClick={prev}
          aria-label="Anuncio anterior"
          className="text-black/60 hover:text-black transition p-1 flex-shrink-0"
        >
          <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        <p className="text-center truncate px-2 text-black transition-opacity duration-300">
          {list[safeIndex]}
        </p>

        <button
          onClick={next}
          aria-label="Siguiente anuncio"
          className="text-black/60 hover:text-black transition p-1 flex-shrink-0"
        >
          <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
