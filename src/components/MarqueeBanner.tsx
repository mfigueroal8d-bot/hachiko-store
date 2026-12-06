'use client';

import React from 'react';
import { useSiteTexts } from '@/context/SiteTextsContext';

export function MarqueeBanner() {
  const { marqueeItems } = useSiteTexts();
  const items = marqueeItems.length > 0 ? marqueeItems : ['HACHIKO CHILE'];

  return (
    <div className="bg-black text-white py-3 overflow-hidden border-y border-surface-900 select-none">
      <div className="flex w-max animate-marquee space-x-12 text-xs sm:text-sm uppercase tracking-widest font-semibold">
        {[...items, ...items, ...items].map((text, idx) => (
          <span key={idx} className="whitespace-nowrap flex items-center gap-2">
            <span className="text-red-600">✦</span>
            <span>{text.replace(/^✦\s*/, '')}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
