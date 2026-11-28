'use client';

import React, { useState, useEffect } from 'react';
import { X, Sparkles, Check, ArrowRight } from 'lucide-react';
import { useCart } from '@/context/CartContext';

export function PromoPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasCopied, setHasCopied] = useState(false);
  const { applyDiscountCode } = useCart();

  useEffect(() => {
    const hasSeen = localStorage.getItem('hachiko_promo_seen');
    if (!hasSeen) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    setIsOpen(false);
    try {
      localStorage.setItem('hachiko_promo_seen', 'true');
    } catch (e) {}
  };

  const handleClaim = () => {
    applyDiscountCode('HACHIKO10');
    setHasCopied(true);
    setTimeout(() => {
      handleDismiss();
    }, 1600);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={handleDismiss} />

      {/* Soft Humanized Card */}
      <div className="relative bg-white w-full max-w-md p-8 sm:p-10 text-center shadow-2xl rounded-3xl z-10 animate-fade-in">
        <button
          onClick={handleDismiss}
          className="absolute top-5 right-5 p-2 text-surface-400 hover:text-black transition rounded-full hover:bg-surface-100"
          aria-label="Cerrar ventana"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center text-red-600 mx-auto mb-4">
          <Sparkles className="w-6 h-6" />
        </div>

        <h3 className="text-2xl sm:text-3xl font-serif text-black font-medium mb-3">
          Un regalo especial para tu primera compra
        </h3>

        <p className="text-xs sm:text-sm text-surface-600 mb-6 leading-relaxed font-light">
          Queremos que vivas la experiencia Hachiko con un <strong>10% OFF</strong> en toda la tienda usando el cupón{' '}
          <span className="font-mono bg-surface-100 px-2.5 py-1 rounded-full font-bold text-black">
            HACHIKO10
          </span>
        </p>

        {hasCopied ? (
          <div className="w-full py-4 bg-black text-white text-xs font-bold uppercase tracking-widest rounded-full flex items-center justify-center gap-2 animate-fade-in">
            <Check className="w-4 h-4 text-red-500" />
            <span>¡Cupón Activado en tu Bolsa!</span>
          </div>
        ) : (
          <button
            onClick={handleClaim}
            className="w-full py-4 bg-black text-white hover:bg-red-600 text-xs font-bold uppercase tracking-widest rounded-full transition flex items-center justify-center gap-2 shadow-lg"
          >
            <span>LO QUIERO</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}

        <div className="mt-4">
          <button
            onClick={handleDismiss}
            className="text-xs text-surface-400 hover:text-surface-700 tracking-wider transition underline"
          >
            No bb, me lo pierdo.
          </button>
        </div>
      </div>
    </div>
  );
}
