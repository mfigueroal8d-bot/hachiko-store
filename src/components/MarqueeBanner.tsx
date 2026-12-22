'use client';

import React from 'react';
import { useSiteTexts } from '@/context/SiteTextsContext';

export function MarqueeBanner() {
  const { marqueeItems } = useSiteTexts();
  const items = marqueeItems.length > 0 ? marqueeItems : ['HACHIKO — BY DANIELA DURÁN'];

  return (
    <div className="w-full max-w-full h-[38px] bg-[#0A0A0A] text-white flex items-center overflow-hidden select-none">
      <div className="flex w-max animate-marquee space-x-10 text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-medium">
        {[...items, ...items, ...items, ...items].map((text, idx) => (
          <span key={idx} className="whitespace-nowrap flex items-center gap-10">
            <span>{text.replace(/^✦\s*/, '')}</span>
            <span className="text-white/35" aria-hidden="true">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}
