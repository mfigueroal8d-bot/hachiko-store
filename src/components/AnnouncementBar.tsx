'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Truck, CreditCard, Sparkles } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

const ICONS = [Truck, CreditCard, Sparkles, Truck];

export function AnnouncementBar() {
  const { announcements } = useSiteTexts();
  const [current, setCurrent] = useState(0);

  const list = announcements.length > 0 ? announcements : ['HACHIKO — BY DANIELA DURÁN'];

  useEffect(() => {
    setCurrent(0);
  }, [list.length]);

  useEffect(() => {
    if (list.length <= 1) return;
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % list.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [list.length]);

  const safeIndex = current % list.length;
  const prev = () => setCurrent((c) => (c === 0 ? list.length - 1 : c - 1));
  const next = () => setCurrent((c) => (c + 1) % list.length);

  const CurrentIcon = ICONS[safeIndex % ICONS.length];

  return (
    <div className="bg-black text-white text-[11px] uppercase tracking-widest py-2.5 px-4 relative z-50 border-b border-surface-900 select-none font-medium">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <button
          onClick={prev}
          aria-label="Anuncio anterior"
          className="text-surface-400 hover:text-white transition p-1"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center gap-2 text-center transition-all duration-300">
          <CurrentIcon className="w-3.5 h-3.5 text-red-500 hidden sm:inline" />
          <span>{list[safeIndex]}</span>
        </div>

        <button
          onClick={next}
          aria-label="Siguiente anuncio"
          className="text-surface-400 hover:text-white transition p-1"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
