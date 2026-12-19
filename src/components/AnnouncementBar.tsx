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
    <div className="w-full max-w-full bg-black text-white/90 text-[9px] sm:text-[10px] uppercase tracking-[0.15em] sm:tracking-[0.22em] py-2 px-3 sm:px-4 relative z-50 select-none font-normal overflow-hidden">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <button
          onClick={prev}
          aria-label="Anuncio anterior"
          className="text-white/40 hover:text-white transition p-0.5"
        >
          <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        <p className="text-center truncate px-3 transition-opacity duration-300">
          {list[safeIndex]}
        </p>

        <button
          onClick={next}
          aria-label="Siguiente anuncio"
          className="text-white/40 hover:text-white transition p-0.5"
        >
          <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
