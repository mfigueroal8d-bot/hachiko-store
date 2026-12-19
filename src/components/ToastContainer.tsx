'use client';

import React from 'react';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import { Check, X, Info } from 'lucide-react';

export function ToastContainer() {
  const { toasts, removeToast } = useCart();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-black text-white px-4 py-3.5 shadow-2xl flex items-center justify-between gap-3 border border-surface-800 animate-slide-up"
        >
          <div className="flex items-center gap-3">
            {toast.productImage ? (
              <div className="relative w-9 h-12 bg-surface-900 overflow-hidden flex-shrink-0">
                <Image src={toast.productImage} alt="Prenda" fill className="object-cover" />
              </div>
            ) : toast.type === 'success' ? (
              <div className="w-6 h-6 border border-white/30 text-white flex items-center justify-center flex-shrink-0">
                <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
              </div>
            ) : (
              <div className="w-6 h-6 border border-white/20 text-surface-300 flex items-center justify-center flex-shrink-0">
                <Info className="w-3.5 h-3.5" strokeWidth={1.5} />
              </div>
            )}
            <p className="text-xs font-light tracking-wide leading-snug">{toast.message}</p>
          </div>

          <button
            onClick={() => removeToast(toast.id)}
            className="text-surface-400 hover:text-white p-1"
            aria-label="Cerrar notificación"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      ))}
    </div>
  );
}
