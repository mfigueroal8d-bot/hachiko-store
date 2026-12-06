'use client';

import React from 'react';
import Link from 'next/link';
import { XCircle, RefreshCw, MessageCircle } from 'lucide-react';

export default function CheckoutFailurePage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="bg-white p-8 sm:p-12 rounded-3xl shadow-sm border border-surface-200">
        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <XCircle className="w-9 h-9" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-serif font-light text-black mb-3">
          El pago no pudo completarse
        </h1>

        <p className="text-xs sm:text-sm text-surface-600 mb-8 leading-relaxed">
          La transacción fue rechazada por la entidad bancaria o cancelada en Mercado Pago.
          Tus prendas siguen reservadas en tu bolsa. Puedes intentar nuevamente con otro medio de pago.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/checkout"
            className="px-6 py-3.5 bg-black text-white text-xs uppercase tracking-widest font-bold hover:bg-red-600 rounded-full transition flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reintentar Pago</span>
          </Link>

          <a
            href="https://wa.me/56987654321?text=Hola!%20Tuve%20un%20problema%20con%20el%20pago%20en%20Hachiko"
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3.5 bg-surface-100 text-black text-xs uppercase tracking-widest font-bold hover:bg-surface-200 rounded-full transition flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Ayuda por WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
