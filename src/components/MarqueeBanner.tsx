'use client';

import React from 'react';

export function MarqueeBanner() {
  const items = [
    '✦ ENVÍOS A TODO CHILE POR $2.990',
    '✦ ENVÍO GRATIS EN COMPRAS SOBRE $60.000',
    '✦ 100% CUERO CHILENO & CONFECCIÓN LOCAL',
    '✦ PAGA CON MERCADO PAGO EN HASTA 6 CUOTAS',
    '✦ RETIRO EN TIENDA EN MENOS DE 24 HRS',
    '✦ CAMBIOS EXTENDIDOS HASTA 30 DÍAS',
  ];

  return (
    <div className="bg-black text-white py-3 overflow-hidden border-y border-surface-900 select-none">
      <div className="flex w-max animate-marquee space-x-12 text-xs sm:text-sm uppercase tracking-widest font-semibold">
        {[...items, ...items, ...items].map((text, idx) => (
          <span key={idx} className="whitespace-nowrap flex items-center gap-2">
            <span className="text-red-600">{text.split(' ')[0]}</span>
            <span>{text.split(' ').slice(1).join(' ')}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
