'use client';

import React, { useState, useEffect } from 'react';
import { X, Check, Copy } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useSiteTexts } from '@/context/SiteTextsContext';

export function PromoPopup() {
  const t = useSiteTexts();
  const { applyDiscountCode } = useCart();

  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ code: string; message: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const hasSeen = localStorage.getItem('hachiko_promo_v2_seen');
      if (!hasSeen) {
        const timer = setTimeout(() => {
          setIsOpen(true);
        }, 3200);
        return () => clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleDismiss = () => {
    setIsOpen(false);
    try {
      localStorage.setItem('hachiko_promo_v2_seen', 'true');
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError('Por favor ingresa tu correo electrónico.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          phone: phone.trim() ? `+56${phone.replace(/[^0-9]/g, '')}` : '',
          source: 'welcome_popup',
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Verifica tu correo e inténtalo nuevamente.');
        return;
      }

      const code = data.code || 'HACHIKO10';
      applyDiscountCode(code);
      setResult({ code, message: data.message });
      try {
        localStorage.setItem('hachiko_promo_v2_seen', 'true');
      } catch {
        // ignore
      }
    } catch {
      setError('No pudimos procesar tu registro. Intenta nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!result?.code) return;
    try {
      await navigator.clipboard.writeText(result.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={handleDismiss}
      />

      {/* Minimalist Editorial Modal (KHY-inspired clean card) */}
      <div className="relative bg-white w-[calc(100%-1.5rem)] max-w-[380px] max-h-[90dvh] overflow-y-auto p-6 sm:p-8 border border-surface-200 shadow-2xl z-10 animate-fade-in">
        <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 p-1.5 text-surface-400 hover:text-black transition"
          aria-label="Cerrar ventana"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>

        {result ? (
          <div className="space-y-5 pt-2">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-surface-500 mb-2">
                Hachiko Club
              </p>
              <h3 className="text-xl font-serif font-normal text-black tracking-wide">
                Tu 10% OFF está listo
              </h3>
              <p className="text-xs text-surface-600 mt-2 leading-relaxed font-light">
                {result.message}
              </p>
            </div>

            <div className="border border-surface-300 bg-surface-50 px-4 py-3 flex items-center justify-between">
              <span className="font-mono text-sm tracking-[0.2em] font-medium text-black">
                {result.code}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.15em] text-surface-600 hover:text-black transition"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleDismiss}
              className="w-full py-3.5 bg-black text-white text-[11px] uppercase tracking-[0.22em] font-medium hover:bg-surface-800 transition"
            >
              Explorar tienda
            </button>
          </div>
        ) : (
          <div className="pt-2">
            <h3 className="text-base sm:text-lg font-medium uppercase tracking-[0.14em] text-black">
              {t.promoTitle}
            </h3>

            <p className="text-xs text-surface-600 mt-2 mb-6 leading-relaxed font-light">
              {t.promoSubtitle}
            </p>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <input
                  type="email"
                  required
                  placeholder="Correo electrónico"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-3 text-base sm:text-xs bg-white border border-surface-300 text-black placeholder:text-surface-400 focus:outline-none focus:border-black transition"
                />
              </div>

              <div className="flex items-center border border-surface-300 focus-within:border-black transition bg-white min-w-0">
                <span className="pl-3.5 pr-2 text-xs text-surface-500 select-none border-r border-surface-200 py-3 flex-shrink-0">
                  +56
                </span>
                <input
                  type="tel"
                  placeholder="Teléfono (opcional)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-w-0 flex-1 px-3 py-3 text-base sm:text-xs bg-transparent text-black placeholder:text-surface-400 focus:outline-none"
                />
              </div>

              {error && (
                <p className="text-[11px] text-red-700 font-normal">{error}</p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-[#181818] hover:bg-black text-white text-[11px] uppercase tracking-[0.22em] font-medium transition disabled:opacity-50 mt-1"
              >
                {isSubmitting ? 'Enviando...' : t.promoButtonText || 'Enviar'}
              </button>
            </form>

            <p className="text-[10px] text-surface-400 mt-4 leading-relaxed font-light">
              Te enviaremos el código a tu correo y además quedará guardado automáticamente en tu bolsa.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
