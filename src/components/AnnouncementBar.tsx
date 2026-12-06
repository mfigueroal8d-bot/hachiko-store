'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Truck, CreditCard, Sparkles } from 'lucide-react';

const ANNOUNCEMENTS = [
  { text: 'ENVÍOS SOLO POR BLUE EXPRESS A TODO CHILE • GRATIS SOBRE $60.000', icon: Truck },
  { text: 'PAGO SEGURO CON MERCADO PAGO • HASTA 6 CUOTAS SIN INTERÉS', icon: CreditCard },
  { text: 'NUEVA COLECCIÓN HACHIKO • BY DANIELA DURÁN', icon: Sparkles },
  { text: 'CAMBIOS Y DEVOLUCIONES HASTA 30 DÍAS', icon: Truck },
];

export function AnnouncementBar() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const prev = () => setCurrent((c) => (c === 0 ? ANNOUNCEMENTS.length - 1 : c - 1));
  const next = () => setCurrent((c) => (c + 1) % ANNOUNCEMENTS.length);

  const CurrentIcon = ANNOUNCEMENTS[current].icon;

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
          <span>{ANNOUNCEMENTS[current].text}</span>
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
