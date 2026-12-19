'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

const FAQS = [
  {
    q: '¿Por qué medio realizan los envíos?',
    a: 'Todos los despachos a Chile continental se realizan a través de Blue Express directamente a tu domicilio.',
  },
  {
    q: '¿Cuánto demora en llegar mi pedido?',
    a: 'La preparación del pedido toma entre 2 y 3 días hábiles una vez confirmado el pago. Desde el despacho (lunes a viernes, excepto festivos), el plazo estimado es de 2 a 4 días hábiles en Santiago y de 3 a 7 días hábiles en regiones.',
  },
  {
    q: '¿Qué medios de pago aceptan?',
    a: 'Aceptamos pagos 100% seguros a través de Mercado Pago: tarjetas de crédito, débito / Redcompra y dinero en cuenta Mercado Pago.',
  },
  {
    q: '¿Cómo funciona el 10% de descuento en mi primera compra?',
    a: 'Al registrarte en el mensaje de bienvenida con tu correo electrónico, recibirás y activarás el código HACHIKO10 para obtener un 10% de descuento en tu primera compra.',
  },
  {
    q: '¿Cómo puedo hacer un cambio o devolución?',
    a: 'Tienes hasta 30 días corridos desde que recibes tu pedido para solicitar cambios, siempre que la prenda esté sin uso y con sus etiquetas originales. Revisa los detalles en nuestra página de Cambios y devoluciones.',
  },
];

export default function AyudaPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const t = useSiteTexts();
  const whatsapp = t.whatsappNumber || '56976689003';
  const email = t.contactEmail || 'contactohachiko@gmail.com';

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-6 lg:px-8 py-14 sm:py-24">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-surface-400 hover:text-black transition mb-10"
      >
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
        <span>Volver a la tienda</span>
      </Link>

      <header className="text-center mb-14">
        <p className="text-[10px] uppercase tracking-[0.26em] text-surface-400 mb-3">
          HACHIKO — Ayuda
        </p>
        <h1 className="text-3xl sm:text-5xl font-serif font-light text-black tracking-wide uppercase">
          Preguntas Frecuentes
        </h1>
      </header>

      {/* FAQs Accordion */}
      <section className="mb-16 border-t border-surface-200 divide-y divide-surface-200">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={idx}>
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full py-5 text-left flex items-center justify-between gap-4 group"
              >
                <span className="text-sm font-normal text-black group-hover:opacity-70 transition">
                  {item.q}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-surface-400 transition-transform flex-shrink-0 ${
                    isOpen ? 'rotate-180 text-black' : ''
                  }`}
                  strokeWidth={1.5}
                />
              </button>
              {isOpen && (
                <div className="pb-6 text-xs sm:text-sm text-surface-600 font-light leading-relaxed pr-8">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Guía de Tallas */}
      <section id="tallas" className="mb-16 scroll-mt-24">
        <h2 className="text-2xl font-serif font-light text-black mb-2">
          Guía de Tallas (cm)
        </h2>
        <p className="text-xs text-surface-500 font-light mb-5 leading-relaxed">
          Medidas corporales de referencia en centímetros. Si estás entre dos tallas, escríbenos y te orientamos según la prenda.
        </p>

        <div className="border border-surface-200 bg-ivory/60 px-5 py-3 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="border-b border-surface-200 text-[10px] uppercase tracking-[0.18em] text-surface-500">
              <tr>
                <th className="py-3 pr-4 font-medium">Talla</th>
                <th className="py-3 px-4 font-medium">Equivalencia</th>
                <th className="py-3 px-4 font-medium">Busto</th>
                <th className="py-3 px-4 font-medium">Cintura</th>
                <th className="py-3 pl-4 font-medium">Cadera</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200/70 text-surface-700 font-light">
              <tr><td className="py-3 pr-4 font-medium text-black">XS</td><td className="py-3 px-4">34</td><td className="py-3 px-4">80 – 84</td><td className="py-3 px-4">60 – 64</td><td className="py-3 pl-4">88 – 92</td></tr>
              <tr><td className="py-3 pr-4 font-medium text-black">S</td><td className="py-3 px-4">36</td><td className="py-3 px-4">85 – 89</td><td className="py-3 px-4">65 – 69</td><td className="py-3 pl-4">93 – 97</td></tr>
              <tr><td className="py-3 pr-4 font-medium text-black">M</td><td className="py-3 px-4">38</td><td className="py-3 px-4">90 – 95</td><td className="py-3 px-4">70 – 75</td><td className="py-3 pl-4">98 – 103</td></tr>
              <tr><td className="py-3 pr-4 font-medium text-black">L</td><td className="py-3 px-4">40</td><td className="py-3 px-4">96 – 102</td><td className="py-3 px-4">76 – 82</td><td className="py-3 pl-4">104 – 110</td></tr>
              <tr><td className="py-3 pr-4 font-medium text-black">XL</td><td className="py-3 px-4">42</td><td className="py-3 px-4">103 – 110</td><td className="py-3 px-4">83 – 90</td><td className="py-3 pl-4">111 – 118</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Direct Contact Box */}
      <div className="bg-ivory border border-surface-200 p-8 sm:p-10 text-center space-y-4">
        <h3 className="text-2xl font-serif font-light text-black">
          ¿Necesitas más ayuda?
        </h3>
        <p className="text-xs text-surface-500 font-light max-w-md mx-auto">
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
            className="px-6 py-3 border border-surface-300 hover:border-black text-black text-[11px] uppercase tracking-[0.2em] transition"
          >
            {email}
          </a>
        </div>
      </div>
    </div>
  );
}
