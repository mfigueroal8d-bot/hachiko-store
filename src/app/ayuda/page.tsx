'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { DEFAULT_FAQ_ITEMS } from '@/lib/default-policies';

export default function AyudaPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const t = useSiteTexts();
  const whatsapp = t.whatsappNumber || '56976689003';
  const email = t.contactEmail || 'contactohachiko@gmail.com';
  const faqs =
    Array.isArray(t.faqItems) && t.faqItems.length > 0 ? t.faqItems : DEFAULT_FAQ_ITEMS;

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-6 lg:px-8 py-14 sm:py-24">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-surface-500 hover:text-black transition mb-10"
      >
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
        <span>Volver a la tienda</span>
      </Link>

      <header className="text-center mb-14">
        <p className="text-[10px] uppercase tracking-[0.26em] text-surface-500 mb-3">
          HACHIKO — Ayuda
        </p>
        <h1 className="text-3xl sm:text-5xl font-serif font-medium text-black tracking-wide uppercase">
          Preguntas Frecuentes
        </h1>
      </header>

      {/* FAQs Accordion */}
      <section className="mb-16 border-t border-surface-200 divide-y divide-surface-200">
        {faqs.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={idx}>
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full py-5 text-left flex items-center justify-between gap-4 group"
              >
                <span className="text-sm font-semibold text-black group-hover:opacity-70 transition">
                  {item.q}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-black transition-transform flex-shrink-0 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.75}
                />
              </button>
              {isOpen && (
                <div className="pb-6 text-xs sm:text-sm text-surface-700 leading-relaxed pr-8 whitespace-pre-line">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Guía de Tallas Completa (XS 34/36 a XXL 44/46) */}
      <section id="tallas" className="mb-16 scroll-mt-24">
        <h2 className="text-2xl font-serif font-medium text-black mb-2">
          Guía de Tallas (cm)
        </h2>
        <p className="text-xs text-surface-600 mb-5 leading-relaxed">
          Equivalencias y medidas corporales de referencia en centímetros. Si estás entre dos tallas, escríbenos y te orientamos según la prenda.
        </p>

        <div className="border border-surface-200 bg-ivory px-5 py-3 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-surface-300 text-[10px] uppercase tracking-[0.18em] text-black">
              <tr>
                <th className="py-3 pr-4 font-semibold">Talla</th>
                <th className="py-3 px-4 font-semibold">Equivalencia</th>
                <th className="py-3 px-4 font-semibold">Busto</th>
                <th className="py-3 px-4 font-semibold">Cintura</th>
                <th className="py-3 pl-4 font-semibold">Cadera</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200 text-black">
              <tr><td className="py-3 pr-4 font-semibold">XS</td><td className="py-3 px-4">34/36</td><td className="py-3 px-4">80 – 84</td><td className="py-3 px-4">60 – 64</td><td className="py-3 pl-4">88 – 92</td></tr>
              <tr><td className="py-3 pr-4 font-semibold">S</td><td className="py-3 px-4">36/38</td><td className="py-3 px-4">85 – 89</td><td className="py-3 px-4">65 – 69</td><td className="py-3 pl-4">93 – 97</td></tr>
              <tr><td className="py-3 pr-4 font-semibold">M</td><td className="py-3 px-4">38/40</td><td className="py-3 px-4">90 – 95</td><td className="py-3 px-4">70 – 75</td><td className="py-3 pl-4">98 – 103</td></tr>
              <tr><td className="py-3 pr-4 font-semibold">L</td><td className="py-3 px-4">40/42</td><td className="py-3 px-4">96 – 102</td><td className="py-3 px-4">76 – 82</td><td className="py-3 pl-4">104 – 110</td></tr>
              <tr><td className="py-3 pr-4 font-semibold">XL</td><td className="py-3 px-4">42/44</td><td className="py-3 px-4">103 – 110</td><td className="py-3 px-4">83 – 90</td><td className="py-3 pl-4">111 – 118</td></tr>
              <tr><td className="py-3 pr-4 font-semibold">XXL</td><td className="py-3 px-4">44/46</td><td className="py-3 px-4">111 – 118</td><td className="py-3 px-4">91 – 98</td><td className="py-3 pl-4">119 – 126</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Direct Contact Box */}
      <div className="bg-ivory border border-surface-200 p-8 sm:p-10 text-center space-y-4">
        <h3 className="text-2xl font-serif font-medium text-black">
          ¿Necesitas más ayuda?
        </h3>
        <p className="text-xs text-surface-600 max-w-md mx-auto">
          Escríbenos directamente por WhatsApp o correo y te respondemos a la brevedad.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola Hachiko! Necesito ayuda con una consulta.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3 bg-black hover:bg-surface-800 text-white text-[11px] uppercase tracking-[0.2em] transition"
          >
            WhatsApp (+{whatsapp})
          </a>
          <a
            href={`mailto:${email}`}
            className="px-6 py-3 border border-black hover:bg-black hover:text-white text-black text-[11px] uppercase tracking-[0.2em] transition"
          >
            {email}
          </a>
        </div>
      </div>
    </div>
  );
}
