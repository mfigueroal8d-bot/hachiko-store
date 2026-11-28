'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { formatCLP } from '@/lib/formatters';
import { X, Trash2, ShoppingBag, ArrowRight, Tag, ShieldCheck, Truck } from 'lucide-react';

export function CartDrawer() {
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    removeItem,
    updateQuantity,
    subtotal,
    freeShippingProgress,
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
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between animate-fade-in border-l border-surface-200">
          {/* Header */}
          <div className="p-6 border-b border-surface-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-black" />
                <h2 className="text-lg font-serif text-black font-semibold">Bolsa de Compras</h2>
                <span className="text-xs bg-surface-100 text-black px-2 py-0.5 rounded-full font-bold">
                  {items.length}
                </span>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="p-1.5 text-surface-400 hover:text-black rounded-full hover:bg-surface-100 transition"
                aria-label="Cerrar bolsa"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping Progress Bar */}
            <div className="mt-4 bg-surface-50 p-3 rounded border border-surface-200">
              <div className="flex items-center justify-between text-xs mb-1.5 font-medium">
                <span className="flex items-center gap-1.5 text-surface-800">
                  <Truck className="w-4 h-4 text-red-600" />
                  {freeShippingProgress.hasFreeShipping ? (
                    <strong className="text-black">¡Tienes Envío Gratis a todo Chile! 🎉</strong>
                  ) : (
                    <span>
                      Te faltan <strong>{formatCLP(freeShippingProgress.remaining)}</strong> para Envío Gratis
                    </span>
                  )}
                </span>
                <span className="text-[11px] text-surface-500 font-bold">
                  {freeShippingProgress.percentage}%
                </span>
              </div>
              <div className="w-full bg-surface-200 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-black h-full transition-all duration-500 rounded-full"
                  style={{ width: `${freeShippingProgress.percentage}%` }}
                />
              </div>
            </div>
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-6 divide-y divide-surface-100">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-full bg-surface-100 flex items-center justify-center text-surface-400 mb-4">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="text-base font-serif text-black mb-1">Tu bolsa está vacía</h3>
                <p className="text-xs text-surface-500 mb-6 max-w-xs">
                  Descubre nuestras prendas exclusivas y añade tus favoritas.
                </p>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="px-6 py-2.5 bg-black text-white text-xs uppercase tracking-widest font-bold hover:bg-surface-800 transition"
                >
                  Explorar Catálogo
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="py-4 flex gap-4">
                  {/* Thumbnail */}
                  <div className="relative w-20 h-24 bg-surface-100 rounded-sm overflow-hidden flex-shrink-0">
                    <Image
                      src={item.product.images[0]}
                      alt={item.product.name}
                      fill
                      className="object-cover"
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-black line-clamp-1">
                          {item.product.name}
                        </h4>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-surface-400 hover:text-red-600 transition p-1"
                          aria-label="Eliminar prenda"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[11px] text-surface-500">
                        <span>Talla: <strong>{item.selectedSize}</strong></span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block border border-surface-300"
                            style={{ backgroundColor: item.selectedColor.hex }}
                          />
                          {item.selectedColor.name}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      {/* Quantity selector */}
                      <div className="flex items-center border border-surface-300 rounded">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-7 h-7 text-xs text-surface-600 hover:bg-surface-100 flex items-center justify-center font-bold"
                        >
                          -
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-black">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-7 h-7 text-xs text-surface-600 hover:bg-surface-100 flex items-center justify-center font-bold"
                        >
                          +
                        </button>
                      </div>

                      <span className="text-xs font-bold text-black">
                        {formatCLP(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout */}
          {items.length > 0 && (
            <div className="p-6 border-t border-surface-200 bg-surface-50 space-y-4">
              {/* Coupon input */}
              <div>
                {discountCode ? (
                  <div className="flex items-center justify-between bg-white text-black text-xs p-2.5 rounded border border-surface-300">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <Tag className="w-3.5 h-3.5 text-red-600" />
                      Cupón <strong>{discountCode}</strong> (10% OFF)
                    </span>
                    <button
                      onClick={removeDiscountCode}
                      className="text-red-600 hover:underline text-[11px] font-bold"
                    >
                      Quitar
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Cupón (ej: HACHIKO10)"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      className="flex-1 text-xs px-3 py-2 bg-white rounded border border-surface-300 focus:outline-none focus:border-black uppercase font-medium"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-black hover:bg-surface-800 text-white text-xs font-bold uppercase tracking-wider rounded transition"
                    >
                      Aplicar
                    </button>
                  </form>
                )}

                {couponFeedback && (
                  <p
                    className={`text-[11px] mt-1 font-medium ${
                      couponFeedback.isError ? 'text-red-600' : 'text-black'
                    }`}
                  >
                    {couponFeedback.text}
                  </p>
                )}
              </div>

              {/* Price summary */}
              <div className="space-y-1.5 text-xs text-surface-600">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-black">{formatCLP(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-red-600 font-bold">
                    <span>Descuento cupón:</span>
                    <span>-{formatCLP(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-surface-500">
                  <span>Envío:</span>
                  <span>
                    {freeShippingProgress.hasFreeShipping ? (
                      <span className="text-black font-bold uppercase">Gratis</span>
                    ) : (
                      'Calculado al checkout'
                    )}
                  </span>
                </div>
                <div className="pt-2 border-t border-surface-200 flex justify-between text-base font-bold text-black">
                  <span>Total estimado:</span>
                  <span className="text-lg text-black">{formatCLP(finalTotal)}</span>
                </div>
              </div>

              {/* Checkout Button */}
              <Link
                href="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="w-full py-4 bg-black text-white hover:bg-red-600 font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg transition duration-200 group"
              >
                <span>Pagar con Mercado Pago</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>

              <div className="flex items-center justify-center gap-4 text-[10px] text-surface-400">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-black" /> Mercado Pago Protegido
                </span>
                <span>•</span>
                <span>Hasta 6 cuotas sin interés</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
