'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, ArrowRight, MessageCircle } from 'lucide-react';

export default function CheckoutPendingPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <div className="bg-white p-8 sm:p-12 rounded-sm shadow-sm border border-stone-200">
        <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <Clock className="w-10 h-10" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-serif text-onyx mb-3">
          Pago Pendiente de Confirmación
        </h1>

        <p className="text-xs sm:text-sm text-stone-600 mb-8 leading-relaxed">
          Tu pago está en proceso de acreditación por parte de Mercado Pago (por ejemplo si pagaste en efectivo o transferencia bancaria). En cuanto se confirme, te llegará el comprobante oficial por correo.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="px-6 py-3.5 bg-onyx text-cream text-xs uppercase tracking-widest font-semibold hover:bg-stone-800 transition flex items-center justify-center gap-2"
          >
            <span>Volver a la Tienda</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <a
            href="https://wa.me/56987654321"
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3.5 bg-emerald-600 text-white text-xs uppercase tracking-widest font-semibold hover:bg-emerald-700 transition flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Escribir por WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
