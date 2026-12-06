'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  HelpCircle,
  Truck,
  CreditCard,
  RefreshCw,
  Ruler,
  MessageCircle,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react';

const FAQS = [
  {
    q: '¿Cuál es el medio de envío que utilizan?',
    a: 'Todos nuestros despachos a Santiago y regiones de Chile se realizan exclusivamente a través de Blue Express (envío a domicilio o retiro en Punto Blue Express).',
  },
  {
    q: '¿Cuánto demora en llegar mi pedido?',
    a: 'Despachamos desde nuestro taller en 24 a 48 horas hábiles. En Región Metropolitana suele llegar en 1 a 2 días hábiles una vez entregado a Blue Express; en otras regiones entre 2 y 4 días hábiles (zonas extremas pueden tomar hasta 6 días hábiles).',
  },
  {
    q: '¿Qué medios de pago aceptan?',
    a: 'Pagas de forma 100% segura por Mercado Pago: tarjetas de crédito (hasta 6 cuotas sin interés según tu banco), tarjetas de débito / Redcompra y dinero en cuenta Mercado Pago.',
  },
  {
    q: '¿Cuándo tengo envío gratis?',
    a: 'En compras iguales o superiores a $60.000 CLP el despacho por Blue Express es completamente gratis a todo Chile.',
  },
  {
    q: '¿Cómo funcionan los cambios y devoluciones?',
    a: 'Tienes hasta 30 días corridos desde que recibes tu prenda para solicitar un cambio de talla o prenda, siempre que esté sin uso, limpia y con todas sus etiquetas originales. Revisa los detalles en nuestra página de Políticas de Cambios & Devoluciones.',
  },
];

export default function AyudaPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs text-surface-500 hover:text-black font-semibold transition mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Volver a la tienda</span>
      </Link>

      {/* Header */}
      <div className="max-w-2xl mb-12">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-red-600">
          Centro de Ayuda
        </span>
        <h1 className="text-3xl sm:text-5xl font-serif font-light text-black mt-2 mb-4">
          Estamos aquí para ayudarte
        </h1>
        <p className="text-sm text-surface-600 leading-relaxed">
          Todo lo que necesitas saber sobre tu compra en HACHIKO: pagos por Mercado Pago, despachos por Blue Express, guía de tallas y políticas de cambios.
        </p>
      </div>

      {/* Quick Access Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-16">
        <Link
          href="/envios-y-pagos#despacho"
          className="p-6 bg-surface-50 hover:bg-black hover:text-white rounded-2xl transition group"
        >
          <Truck className="w-5 h-5 text-red-600 mb-3" />
          <h2 className="text-sm font-bold uppercase tracking-wider mb-1">
            Envíos por Blue Express
          </h2>
          <p className="text-xs text-surface-500 group-hover:text-surface-300 leading-relaxed">
            Despachos exclusivos por Blue Express a todo Chile. Gratis sobre $60.000.
          </p>
        </Link>

        <Link
          href="/envios-y-pagos#pagos"
          className="p-6 bg-surface-50 hover:bg-black hover:text-white rounded-2xl transition group"
        >
          <CreditCard className="w-5 h-5 text-red-600 mb-3" />
          <h2 className="text-sm font-bold uppercase tracking-wider mb-1">
            Pago por Mercado Pago
          </h2>
          <p className="text-xs text-surface-500 group-hover:text-surface-300 leading-relaxed">
            Débito, crédito y cuotas sin interés con protección al comprador.
          </p>
        </Link>

        <Link
          href="/cambios-y-devoluciones"
          className="p-6 bg-surface-50 hover:bg-black hover:text-white rounded-2xl transition group"
        >
          <RefreshCw className="w-5 h-5 text-red-600 mb-3" />
          <h2 className="text-sm font-bold uppercase tracking-wider mb-1">
            Cambios & Devoluciones
          </h2>
          <p className="text-xs text-surface-500 group-hover:text-surface-300 leading-relaxed">
            Conoce los plazos, requisitos y pasos para cambios o garantía.
          </p>
        </Link>
      </div>

      {/* Guía de Tallas */}
      <section id="tallas" className="mb-16 scroll-mt-28">
        <div className="flex items-center gap-2 mb-4">
          <Ruler className="w-5 h-5 text-red-600" />
          <h2 className="text-2xl font-serif text-black">Guía de Tallas HACHIKO (cm)</h2>
        </div>
        <p className="text-xs text-surface-500 mb-5">
          Medidas corporales de referencia en centímetros para confección chilena. Si estás entre dos tallas, te recomendamos elegir según el calce deseado o escribirnos por WhatsApp para asesorarte.
        </p>

        <div className="bg-surface-50 rounded-2xl p-4 sm:p-6 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-black font-bold uppercase border-b border-surface-200">
              <tr>
                <th className="py-3 pr-4">Talla</th>
                <th className="py-3 px-4">Equivalencia</th>
                <th className="py-3 px-4">Busto (cm)</th>
                <th className="py-3 px-4">Cintura (cm)</th>
                <th className="py-3 pl-4">Cadera (cm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200/70 text-surface-700">
              <tr><td className="py-3 pr-4 font-bold text-black">XS</td><td className="py-3 px-4">34</td><td className="py-3 px-4">80 - 84</td><td className="py-3 px-4">60 - 64</td><td className="py-3 pl-4">88 - 92</td></tr>
              <tr><td className="py-3 pr-4 font-bold text-black">S</td><td className="py-3 px-4">36</td><td className="py-3 px-4">85 - 89</td><td className="py-3 px-4">65 - 69</td><td className="py-3 pl-4">93 - 97</td></tr>
              <tr><td className="py-3 pr-4 font-bold text-black">M</td><td className="py-3 px-4">38</td><td className="py-3 px-4">90 - 95</td><td className="py-3 px-4">70 - 75</td><td className="py-3 pl-4">98 - 103</td></tr>
              <tr><td className="py-3 pr-4 font-bold text-black">L</td><td className="py-3 px-4">40</td><td className="py-3 px-4">96 - 102</td><td className="py-3 px-4">76 - 82</td><td className="py-3 pl-4">104 - 110</td></tr>
              <tr><td className="py-3 pr-4 font-bold text-black">XL</td><td className="py-3 px-4">42</td><td className="py-3 px-4">103 - 110</td><td className="py-3 px-4">83 - 90</td><td className="py-3 pl-4">111 - 118</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQs */}
      <section className="mb-16">
        <div className="flex items-center gap-2 mb-6">
          <HelpCircle className="w-5 h-5 text-red-600" />
          <h2 className="text-2xl font-serif text-black">Preguntas Frecuentes</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={idx} className="bg-surface-50 rounded-2xl overflow-hidden">
                <button
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4"
                >
                  <span className="text-sm font-semibold text-black">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-surface-500 transition-transform flex-shrink-0 ${
                      isOpen ? 'rotate-180 text-black' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-xs text-surface-600 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Direct Contact CTA */}
      <div className="bg-black text-white rounded-3xl p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-red-500 mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Atención Personalizada</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-serif font-light">
            ¿Todavía tienes alguna duda con tu talla o pedido?
          </h3>
          <p className="text-xs text-surface-400 mt-1">
            Escríbenos directamente y te respondemos con cariño de lunes a viernes.
          </p>
        </div>

        <a
          href="https://wa.me/56987654321?text=Hola%20Hachiko!%20Necesito%20ayuda%20con%20una%20consulta"
          target="_blank"
          rel="noopener noreferrer"
          className="px-6 py-3.5 bg-white hover:bg-red-600 text-black hover:text-white rounded-full text-xs font-bold uppercase tracking-widest transition flex items-center gap-2 whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Escribir por WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
