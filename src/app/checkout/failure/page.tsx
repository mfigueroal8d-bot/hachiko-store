'use client';

import React, { useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { X, RefreshCw, MessageCircle } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

function FailureContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');
  const receiptToken = searchParams.get('token');
  const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id');
  const t = useSiteTexts();
  const whatsapp = t.whatsappNumber || '56976689003';

  useEffect(() => {
    if (orderId && receiptToken && paymentId) {
      fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId, receiptToken }),
      }).catch(console.error);
    }
  }, [orderId, receiptToken, paymentId]);

  return (
    <div className="max-w-xl mx-auto px-5 py-20 text-center">
      <div className="bg-white p-8 sm:p-12 border border-surface-200">
        <div className="w-12 h-12 border border-surface-300 text-black flex items-center justify-center mx-auto mb-6">
          <X className="w-5 h-5" strokeWidth={1.5} />
        </div>

        <h1 className="text-2xl sm:text-3xl font-serif font-light text-black mb-3">
          El pago no pudo completarse
        </h1>

        <p className="text-xs sm:text-sm text-surface-600 mb-8 leading-relaxed font-light">
          La transacción fue rechazada o cancelada en Mercado Pago. Tus prendas siguen guardadas en tu bolsa para que puedas reintentar.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/checkout"
            className="px-6 py-3.5 bg-black text-white text-[11px] uppercase tracking-[0.2em] hover:bg-surface-800 transition flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Reintentar pago</span>
          </Link>

          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola Hachiko! Tuve un problema con el pago en la tienda.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3.5 border border-surface-300 hover:border-black text-black text-[11px] uppercase tracking-[0.2em] transition flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Ayuda por WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutFailurePage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-surface-500 text-xs">Cargando estado...</div>}>
      <FailureContent />
    </Suspense>
  );
}
