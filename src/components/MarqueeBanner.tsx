'use client';

import React from 'react';
import { useSiteTexts } from '@/context/SiteTextsContext';

export function MarqueeBanner() {
  const { marqueeItems } = useSiteTexts();
  const items = marqueeItems.length > 0 ? marqueeItems : ['HACHIKO — BY DANIELA DURÁN'];

  return (
    <div className="w-full max-w-full bg-ivory text-surface-600 py-3 overflow-hidden border-b border-surface-200 select-none">
      <div className="flex w-max animate-marquee space-x-12 text-[10px] uppercase tracking-[0.26em] font-normal">
        {[...items, ...items, ...items].map((text, idx) => (
          <span key={idx} className="whitespace-nowrap flex items-center gap-12">
            <span>{text.replace(/^✦\s*/, '')}</span>
            <span className="text-surface-300" aria-hidden="true">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}
