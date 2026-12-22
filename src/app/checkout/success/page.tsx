'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { Order } from '@/types';
import { formatCLP } from '@/lib/formatters';
import { Check, MessageCircle, ArrowRight, Truck, FileDown } from 'lucide-react';

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');
  const receiptToken = searchParams.get('token');
  const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id');
  const { clearCart } = useCart();
  const t = useSiteTexts();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const whatsapp = t.whatsappNumber || '56976689003';

  useEffect(() => {
    clearCart();

    if (orderId && receiptToken) {
      const tokenQuery = `?token=${encodeURIComponent(receiptToken)}`;
      fetch(`/api/orders/${encodeURIComponent(orderId)}${tokenQuery}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.order) {
            setOrder(data.order);
            if (
              paymentId &&
              (data.order.status === 'pending' ||
                data.order.status === 'in_process' ||
                data.order.status === 'approved')
            ) {
              fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'approved', paymentId, receiptToken }),
              })
                .then((r) => (r.ok ? r.json() : null))
                .then((updated) => {
                  if (updated?.order) setOrder(updated.order);
                })
                .catch(console.error);
            }
          }
        })
        .catch(console.error)
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [orderId, receiptToken, paymentId, clearCart]);

  return (
    <div className="max-w-2xl mx-auto px-5 py-16 sm:py-24">
      <div className="bg-white p-8 sm:p-12 border border-surface-200 text-center animate-fade-in">
        <div className="w-12 h-12 border border-black text-black flex items-center justify-center mx-auto mb-6">
          <Check className="w-5 h-5" strokeWidth={1.5} />
        </div>

        <p className="text-[10px] uppercase tracking-[0.26em] text-surface-500">
          Pago confirmado
        </p>

        <h1 className="text-3xl sm:text-4xl font-serif font-light text-black mt-3 mb-3">
          Gracias por tu compra
        </h1>

        <p className="text-xs sm:text-sm text-surface-600 max-w-md mx-auto mb-8 leading-relaxed font-light">
          Recibimos tu orden y comenzaremos a preparar tus prendas para despacho por Blue Express.
        </p>

        {isLoading ? (
          <div className="py-8 text-xs text-surface-400">Cargando detalles de tu orden...</div>
        ) : (
          order && (
            <div className="bg-ivory border border-surface-200 p-6 text-left mb-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-surface-200 text-xs">
                <div>
                  <span className="text-surface-500">Orden:</span>
                  <span className="font-medium text-black ml-1.5 font-mono">{order.orderNumber}</span>
                </div>
                <div>
                  <span className="text-surface-500">Mercado Pago:</span>
                  <span className="font-mono text-surface-700 ml-1">
                    {paymentId || order.paymentId || 'Aprobado'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-surface-600 font-light">
                <div>
                  <h4 className="text-[10px] uppercase tracking-[0.2em] text-black font-medium mb-1.5">
                    Destinataria
                  </h4>
                  <p>{order.customer.firstName} {order.customer.lastName}</p>
                  <p>RUT: {order.customer.rut}</p>
                  <p>{order.customer.email}</p>
                  <p>{order.customer.phone}</p>
                </div>

                <div>
                  <h4 className="text-[10px] uppercase tracking-[0.2em] text-black font-medium mb-1.5">
                    {order.shippingMode === 'pickup_concepcion'
                      ? 'Retiro Espacio Huellas Concepción'
                      : order.shippingMode === 'delivery_arauco'
                      ? 'Delivery Arauco (Fines de semana)'
                      : 'Despacho Blue Express'}
                  </h4>
                  <p>{order.customer.address} {order.customer.apartment ? `(${order.customer.apartment})` : ''}</p>
                  <p>{order.customer.commune}, {order.customer.region}</p>
                  {order.shippingMode === 'por_pagar' && (
                    <p className="mt-1.5 inline-block text-[10px] uppercase tracking-wider font-semibold bg-black text-white px-2 py-0.5">
                      Envío por pagar en destino
                    </p>
                  )}
                  {order.shippingMode === 'pickup_concepcion' && (
                    <p className="mt-1.5 inline-block text-[10px] uppercase tracking-wider font-semibold bg-black text-white px-2 py-0.5">
                      Retiro gratis · Lun-Vie 11-19 / Sáb 11-16
                    </p>
                  )}
                  {order.shippingMode === 'delivery_arauco' && (
                    <p className="mt-1.5 inline-block text-[10px] uppercase tracking-wider font-semibold bg-black text-white px-2 py-0.5">
                      Delivery gratuito fines de semana
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-surface-200">
                <h4 className="text-[10px] uppercase tracking-[0.2em] text-black font-medium mb-2">
                  Prendas
                </h4>
                <div className="space-y-1.5 text-xs font-light">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-surface-700">
                      <span>
                        {item.quantity}x {item.product.name} ({item.selectedSize}, {item.selectedColor.name})
                      </span>
                      <span className="font-medium text-black">{formatCLP(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-surface-200 flex justify-between items-center text-sm font-medium text-black">
                <span>Total pagado</span>
                <span>{formatCLP(order.total)}</span>
              </div>
            </div>
          )
        )}

        <div className="flex flex-col sm:flex-row flex-wrap gap-3 justify-center">
          {order && receiptToken && (
            <a
              href={`/api/orders/${encodeURIComponent(order.id)}/receipt?token=${encodeURIComponent(receiptToken)}`}
              className="px-6 py-3.5 bg-black hover:bg-surface-800 text-white text-[11px] uppercase tracking-[0.2em] transition flex items-center justify-center gap-2"
            >
              <FileDown className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Descargar Boleta PDF</span>
            </a>
          )}

          <Link
            href={order ? `/seguimiento?orden=${encodeURIComponent(order.orderNumber)}` : '/seguimiento'}
            className={`px-6 py-3.5 text-[11px] uppercase tracking-[0.2em] transition flex items-center justify-center gap-2 ${
              order && receiptToken
                ? 'border border-black text-black hover:bg-black hover:text-white'
                : 'bg-black hover:bg-surface-800 text-white'
            }`}
          >
            <Truck className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Seguir mi pedido</span>
          </Link>

          <Link
            href="/"
            className="px-6 py-3.5 border border-surface-300 hover:border-black text-black text-[11px] uppercase tracking-[0.2em] transition flex items-center justify-center gap-2"
          >
            <span>Volver a la tienda</span>
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </Link>

          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola Hachiko! Acabo de realizar un pedido y tengo una consulta.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3.5 border border-surface-300 hover:border-black text-black text-[11px] uppercase tracking-[0.2em] transition flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Consultar por WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-surface-500 text-xs">Cargando comprobante...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
