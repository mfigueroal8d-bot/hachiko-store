'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { formatCLP } from '@/lib/formatters';
import { X, Trash2, ShoppingBag, ArrowRight, Tag } from 'lucide-react';

export function CartDrawer() {
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    removeItem,
    updateQuantity,
    subtotal,
    discountCode,
    discountAmount,
    applyDiscountCode,
    removeDiscountCode,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ text: string; isError: boolean } | null>(null);

  if (!isCartOpen) return null;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyDiscountCode(couponInput);
    setCouponFeedback({ text: res.message, isError: !res.success });
    if (res.success) setCouponInput('');
  };

  const finalTotal = subtotal - discountAmount;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-4 sm:pl-10">
        <div className="w-screen max-w-md h-[100dvh] bg-white shadow-2xl flex flex-col justify-between animate-fade-in border-l border-surface-200">
          {/* Header */}
          <div className="px-6 py-5 border-b border-surface-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-4 h-4 text-black" strokeWidth={1.5} />
              <h2 className="text-xs uppercase tracking-[0.22em] text-black font-medium">
                Bolsa ({items.length})
              </h2>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-1 text-surface-400 hover:text-black transition"
              aria-label="Cerrar bolsa"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* Items */}
          <div className="flex-1 overflow-y-auto px-6 divide-y divide-surface-100">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <ShoppingBag className="w-8 h-8 text-surface-300 mb-4" strokeWidth={1.2} />
                <h3 className="text-lg font-serif font-light text-black mb-1">
                  Tu bolsa está vacía
                </h3>
                <p className="text-xs text-surface-500 mb-7 max-w-xs font-light">
                  Explora nuestra colección y agrega tus prendas favoritas.
                </p>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="px-7 py-3 bg-black text-white text-[11px] uppercase tracking-[0.2em] hover:bg-surface-800 transition"
                >
                  Explorar tienda
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="py-5 flex gap-4">
                  <div className="relative w-20 h-24 bg-surface-100 overflow-hidden flex-shrink-0">
                    <Image
                      src={item.product.images[0] || '/logo-black.png'}
                      alt={item.product.name}
                      fill
                      className="object-cover"
                    />
                  </div>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="text-xs font-medium tracking-wide text-black line-clamp-1">
                          {item.product.name}
                        </h4>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-surface-400 hover:text-black transition p-0.5"
                          aria-label="Eliminar prenda"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[11px] text-surface-500 font-light">
                        <span>Talla {item.selectedSize}</span>
                        <span>·</span>
                        <span>{item.selectedColor.name}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-surface-300">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-7 h-7 text-xs text-surface-600 hover:text-black flex items-center justify-center"
                        >
                          −
                        </button>
                        <span className="w-7 text-center text-xs text-black">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-7 h-7 text-xs text-surface-600 hover:text-black flex items-center justify-center"
                        >
                          +
                        </button>
                      </div>

                      <span className="text-xs font-medium text-black">
                        {formatCLP(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {items.length > 0 && (
            <div className="p-6 border-t border-surface-200 bg-ivory space-y-4">
              <div>
                {discountCode ? (
                  <div className="flex items-center justify-between bg-white text-black text-xs px-3 py-2.5 border border-surface-300">
                    <span className="flex items-center gap-1.5 font-normal">
                      <Tag className="w-3.5 h-3.5 text-surface-500" strokeWidth={1.5} />
                      Código <strong className="font-medium">{discountCode}</strong> (10% OFF)
                    </span>
                    <button
                      onClick={removeDiscountCode}
                      className="text-surface-500 hover:text-black underline text-[11px]"
                    >
                      Quitar
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Código de descuento"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      className="flex-1 text-base sm:text-xs px-3 py-2.5 bg-white border border-surface-300 focus:outline-none focus:border-black uppercase"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 bg-black hover:bg-surface-800 text-white text-[10px] uppercase tracking-[0.18em] transition"
                    >
                      Aplicar
                    </button>
                  </form>
                )}

                {couponFeedback && (
                  <p
                    className={`text-[11px] mt-1.5 ${
                      couponFeedback.isError ? 'text-red-700' : 'text-surface-700'
                    }`}
                  >
                    {couponFeedback.text}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 text-xs text-surface-600 font-light">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-black font-normal">{formatCLP(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-black">
                    <span>Descuento (10%)</span>
                    <span>−{formatCLP(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-surface-500">
                  <span>Envío Blue Express</span>
                  <span>Calculado al checkout</span>
                </div>
                <div className="pt-2.5 border-t border-surface-200 flex justify-between text-sm font-medium text-black">
                  <span>Total estimado</span>
                  <span>{formatCLP(finalTotal)}</span>
                </div>
              </div>

              <Link
                href="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="w-full py-3.5 bg-black text-white hover:bg-surface-800 text-[11px] uppercase tracking-[0.22em] font-medium flex items-center justify-center gap-2 transition"
              >
                <span>Finalizar compra</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
