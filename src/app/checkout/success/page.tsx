'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { Order } from '@/types';
import { formatCLP } from '@/lib/formatters';
import { CheckCircle, Truck, Package, MessageCircle, ArrowRight, ShieldCheck } from 'lucide-react';

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');
  const paymentId = searchParams.get('payment_id') || searchParams.get('collection_id');
  const { clearCart } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Clear cart upon successful order
    clearCart();

    if (orderId) {
      fetch(`/api/orders/${orderId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.order) {
            setOrder(data.order);
            // If paymentId was passed in URL, mark as approved
            if (paymentId && data.order.status !== 'approved') {
              fetch(`/api/orders/${orderId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'approved', paymentId }),
              });
            }
          }
        })
        .catch(console.error)
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, [orderId, paymentId]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-16 sm:py-24">
      <div className="bg-white p-8 sm:p-12 rounded-sm shadow-md border border-stone-200 text-center animate-fade-in">
        {/* Animated Checkmark */}
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
          <CheckCircle className="w-10 h-10" />
        </div>

        <span className="text-xs uppercase font-bold tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
          ¡Pago Exitoso con Mercado Pago!
        </span>

        <h1 className="text-3xl sm:text-4xl font-serif text-onyx mt-4 mb-2">
          ¡Gracias por tu compra en Hachiko!
        </h1>

        <p className="text-sm text-stone-600 max-w-md mx-auto mb-8 leading-relaxed">
          Hemos recibido tu orden y ya estamos preparando tus prendas con todo el cuidado en nuestro taller.
        </p>

        {/* Order Details Card */}
        {order && (
          <div className="bg-stone-50 p-6 rounded text-left border border-stone-200 mb-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stone-200 text-xs">
              <div>
                <span className="text-stone-500">Número de Orden:</span>
                <span className="font-bold text-stone-900 ml-1.5 font-mono text-sm">{order.orderNumber}</span>
              </div>
              <div>
                <span className="text-stone-500">ID Mercado Pago:</span>
                <span className="font-mono text-stone-700 ml-1">{paymentId || order.paymentId || 'Aprobado'}</span>
              </div>
            </div>

            {/* Customer & Address */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-stone-600">
              <div>
                <h4 className="font-bold uppercase tracking-wider text-onyx mb-1">Destinataria:</h4>
                <p>{order.customer.firstName} {order.customer.lastName}</p>
                <p>RUT: {order.customer.rut}</p>
                <p>Email: {order.customer.email}</p>
                <p>Fono: {order.customer.phone}</p>
              </div>

              <div>
                <h4 className="font-bold uppercase tracking-wider text-onyx mb-1">Dirección de Despacho:</h4>
                <p>{order.customer.address} {order.customer.apartment ? `(${order.customer.apartment})` : ''}</p>
                <p>{order.customer.commune}, {order.customer.region}</p>
                <p className="text-emerald-700 font-medium mt-1">🚚 Despacho asegurado</p>
              </div>
            </div>

            {/* Items Summary */}
            <div className="pt-3 border-t border-stone-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-onyx mb-2">Prendas:</h4>
              <div className="space-y-2 text-xs">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center text-stone-700">
                    <span>
                      {item.quantity}x {item.product.name} (Talla: {item.selectedSize}, {item.selectedColor.name})
                    </span>
                    <span className="font-semibold text-onyx">{formatCLP(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Total */}
            <div className="pt-3 border-t border-stone-200 flex justify-between items-center text-sm font-bold text-onyx">
              <span>Total Pagado:</span>
              <span className="text-base text-emerald-800">{formatCLP(order.total)}</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="px-6 py-3.5 bg-onyx hover:bg-stone-800 text-cream text-xs uppercase tracking-widest font-semibold rounded transition flex items-center justify-center gap-2"
          >
            <span>Volver a la tienda</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <a
            href="https://wa.me/56987654321?text=Hola!%20Acabo%20de%20comprar%20en%20Hachiko%20y%20quiero%20consultar%20por%20mi%20pedido"
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs uppercase tracking-widest font-semibold rounded transition flex items-center justify-center gap-2"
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
    <Suspense fallback={<div className="py-20 text-center text-stone-500">Cargando comprobante...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
