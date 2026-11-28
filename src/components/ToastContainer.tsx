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
          className="pointer-events-auto bg-black text-white p-3.5 rounded shadow-2xl flex items-center justify-between gap-3 border border-surface-800 animate-slide-up"
        >
          <div className="flex items-center gap-3">
            {toast.productImage ? (
              <div className="relative w-10 h-12 bg-surface-900 rounded overflow-hidden flex-shrink-0">
                <Image src={toast.productImage} alt="Prenda" fill className="object-cover" />
              </div>
            ) : toast.type === 'success' ? (
              <div className="w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center flex-shrink-0">
                <Check className="w-4 h-4" />
              </div>
            ) : (
              <div className="w-7 h-7 rounded-full bg-surface-800 text-surface-200 flex items-center justify-center flex-shrink-0">
                <Info className="w-4 h-4" />
              </div>
            )}
            <p className="text-xs font-medium leading-snug">{toast.message}</p>
          </div>

          <button
            onClick={() => removeToast(toast.id)}
            className="text-surface-400 hover:text-white p-1"
            aria-label="Cerrar notificación"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
