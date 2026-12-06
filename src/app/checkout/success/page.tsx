'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { Order } from '@/types';
import { formatCLP } from '@/lib/formatters';
import { CheckCircle, MessageCircle, ArrowRight } from 'lucide-react';

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');
  const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id');
  const { clearCart } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    clearCart();

    if (orderId) {
      fetch(`/api/orders/${orderId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.order) {
            setOrder(data.order);
            if (paymentId && data.order.status !== 'approved') {
              fetch(`/api/orders/${orderId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'approved', paymentId }),
              }).catch(console.error);
            }
          }
        })
        .catch(console.error)
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [orderId, paymentId, clearCart]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-16 sm:py-24">
      <div className="bg-white p-8 sm:p-12 rounded-3xl shadow-sm border border-surface-200 text-center animate-fade-in">
        <div className="w-16 h-16 bg-black text-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-md">
          <CheckCircle className="w-9 h-9 text-red-500" />
        </div>

        <span className="text-[11px] uppercase font-bold tracking-widest text-black bg-surface-100 px-3.5 py-1.5 rounded-full">
          Pago Confirmado por Mercado Pago
        </span>

        <h1 className="text-3xl sm:text-4xl font-serif font-light text-black mt-5 mb-2">
          ¡Gracias por tu compra en HACHIKO!
        </h1>

        <p className="text-sm text-surface-600 max-w-md mx-auto mb-8 leading-relaxed">
          Hemos recibido tu orden y ya estamos preparando tus prendas para despachar por Blue Express.
        </p>

        {isLoading ? (
          <div className="py-8 text-xs text-surface-400">Cargando detalles de tu orden...</div>
        ) : (
          order && (
            <div className="bg-surface-50 p-6 rounded-2xl text-left mb-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-surface-200 text-xs">
                <div>
                  <span className="text-surface-500">Número de Orden:</span>
                  <span className="font-bold text-black ml-1.5 font-mono text-sm">{order.orderNumber}</span>
                </div>
                <div>
                  <span className="text-surface-500">ID Mercado Pago:</span>
                  <span className="font-mono text-surface-700 ml-1">{paymentId || order.paymentId || 'Aprobado'}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-surface-600">
                <div>
                  <h4 className="font-bold uppercase tracking-wider text-black mb-1">Destinataria:</h4>
                  <p>{order.customer.firstName} {order.customer.lastName}</p>
                  <p>RUT: {order.customer.rut}</p>
                  <p>Email: {order.customer.email}</p>
                  <p>Fono: {order.customer.phone}</p>
                </div>

                <div>
                  <h4 className="font-bold uppercase tracking-wider text-black mb-1">Despacho Blue Express:</h4>
                  <p>{order.customer.address} {order.customer.apartment ? `(${order.customer.apartment})` : ''}</p>
                  <p>{order.customer.commune}, {order.customer.region}</p>
                  <p className="text-black font-semibold mt-1">Envío asegurado vía Blue Express</p>
                </div>
              </div>

              <div className="pt-3 border-t border-surface-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-black mb-2">Prendas:</h4>
                <div className="space-y-2 text-xs">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-surface-700">
                      <span>
                        {item.quantity}x {item.product.name} (Talla: {item.selectedSize}, {item.selectedColor.name})
                      </span>
                      <span className="font-semibold text-black">{formatCLP(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-surface-200 flex justify-between items-center text-sm font-bold text-black">
                <span>Total Pagado:</span>
                <span className="text-base text-black">{formatCLP(order.total)}</span>
              </div>
            </div>
          )
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="px-6 py-3.5 bg-black hover:bg-red-600 text-white text-xs uppercase tracking-widest font-bold rounded-full transition flex items-center justify-center gap-2"
          >
            <span>Volver a la tienda</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <a
            href="https://wa.me/56987654321?text=Hola!%20Acabo%20de%20comprar%20en%20Hachiko%20y%20quiero%20consultar%20por%20mi%20pedido"
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3.5 bg-surface-100 hover:bg-surface-200 text-black text-xs uppercase tracking-widest font-bold rounded-full transition flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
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
