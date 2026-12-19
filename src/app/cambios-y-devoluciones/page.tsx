'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

export default function CambiosYDevolucionesPage() {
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
        <h1 className="text-3xl sm:text-5xl font-serif font-light text-black tracking-wide uppercase">
          Cambios y Devoluciones
        </h1>
      </header>

      <div className="space-y-12 text-sm text-surface-700 font-light leading-[1.85]">
        <p>
          Queremos que disfrutes cada prenda que elijas en HACHIKO. Si necesitas realizar un cambio o ejercer tu garantía, aquí detallamos nuestras condiciones de forma clara y transparente.
        </p>

        {/* 1. Cambios */}
        <section className="space-y-4 pt-6 border-t border-surface-200">
          <h2 className="text-xl sm:text-2xl font-serif font-normal text-black">
            1. Cambios de talla o prenda (30 días)
          </h2>
          <p>
            Cuentas con un plazo de <strong className="font-medium text-black">30 días corridos</strong> desde la recepción de tu pedido para solicitar un cambio de talla, color o por otra prenda disponible de igual o mayor valor (pagando la diferencia si corresponde).
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>La prenda debe encontrarse sin uso, sin lavar, sin perfumes ni manchas.</li>
            <li>Debe conservar todas sus etiquetas originales y empaque en buen estado.</li>
            <li>Es necesario presentar el número de orden o comprobante de pago de Mercado Pago.</li>
          </ul>
        </section>

        {/* 2. Condiciones especiales */}
        <section className="space-y-4 pt-6 border-t border-surface-200">
          <h2 className="text-xl sm:text-2xl font-serif font-normal text-black">
            2. Condiciones especiales por higiene
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong className="font-medium text-black">Bikinis y trajes de baño:</strong> solo se aceptan cambios si mantienen intacto el protector higiénico original y sin señales de uso.
            </li>
            <li>
              <strong className="font-medium text-black">Accesorios y prendas en liquidación final:</strong> solo aplican a cambio o devolución en caso de falla de fabricación.
            </li>
          </ul>
        </section>

        {/* 3. Devoluciones y Garantía Legal */}
        <section className="space-y-4 pt-6 border-t border-surface-200">
          <h2 className="text-xl sm:text-2xl font-serif font-normal text-black">
            3. Devoluciones y garantía legal
          </h2>
          <p>
            <strong className="font-medium text-black">Derecho a retracto (10 días):</strong> En compras online puedes solicitar la devolución dentro de los 10 días corridos desde la recepción, siempre que el producto esté sin uso y con sus etiquetas y embalaje intactos.
          </p>
          <p>
            <strong className="font-medium text-black">Garantía legal (6 meses):</strong> Conforme a la Ley del Consumidor en Chile, si una prenda presenta falla de fabricación dentro de los 6 meses posteriores a la compra, puedes optar por cambio, reparación gratuita o devolución íntegra de tu dinero.
          </p>
          <p>
            <strong className="font-medium text-black">Reembolsos:</strong> Una vez recibida y revisada la prenda, el reembolso se procesa mediante Mercado Pago al mismo medio de pago utilizado en un plazo máximo de 5 días hábiles.
          </p>
        </section>

        {/* 4. Despachos en cambios */}
        <section className="space-y-4 pt-6 border-t border-surface-200">
          <h2 className="text-xl sm:text-2xl font-serif font-normal text-black">
            4. Envíos en cambios
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong className="font-medium text-black">Por falla de fabricación o error en el envío:</strong> HACHIKO asume los costos de retiro y nuevo despacho por Blue Express.
            </li>
            <li>
              <strong className="font-medium text-black">Por cambio voluntario de talla o modelo:</strong> los costos de despacho de ida y vuelta corren por cuenta de la clienta.
            </li>
          </ul>
        </section>

        {/* 5. Cómo solicitar */}
        <section className="bg-ivory border border-surface-200 p-8 sm:p-10 space-y-5">
          <h2 className="text-2xl font-serif font-light text-black">
            ¿Cómo solicitar tu cambio?
          </h2>
          <p className="text-xs sm:text-sm text-surface-600 leading-relaxed">
            Escríbenos por WhatsApp o correo electrónico indicando tu número de orden (<code className="font-mono text-black">HACH-...</code>) y el motivo de tu solicitud. Te guiaremos paso a paso.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola Hachiko! Quiero solicitar un cambio o devolución para mi orden ')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 bg-black hover:bg-surface-800 text-white text-[11px] uppercase tracking-[0.2em] transition"
            >
              Escribir por WhatsApp
            </a>
            <a
              href={`mailto:${email}?subject=${encodeURIComponent('Solicitud de cambio o devolución — Hachiko')}`}
              className="px-6 py-3 border border-surface-300 hover:border-black text-black text-[11px] uppercase tracking-[0.2em] transition"
            >
              Enviar correo
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
