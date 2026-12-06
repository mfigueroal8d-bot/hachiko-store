import React from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, CheckCircle2, AlertCircle, MessageCircle, ShieldCheck } from 'lucide-react';

export default function CambiosYDevolucionesPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs text-surface-500 hover:text-black font-semibold transition mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Volver a la tienda</span>
      </Link>

      <div className="max-w-2xl mb-12">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-red-600">
          Garantía HACHIKO
        </span>
        <h1 className="text-3xl sm:text-5xl font-serif font-light text-black mt-2 mb-4">
          Políticas de Cambios & Devoluciones
        </h1>
        <p className="text-sm text-surface-600 leading-relaxed">
          Queremos que ames cada prenda que elijas. Si necesitas cambiar tu talla o ejercer tu derecho de garantía, aquí te explicamos de forma clara y transparente cómo hacerlo.
        </p>
      </div>

      <div className="space-y-8">
        {/* Plazos */}
        <section className="bg-surface-50 rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5">
            <RefreshCw className="w-5 h-5 text-red-600" />
            <h2 className="text-xl font-serif text-black">1. Cambios de Talla o Prenda (30 días)</h2>
          </div>
          <p className="text-xs sm:text-sm text-surface-700 leading-relaxed">
            Cuentas con un plazo de <strong>30 días corridos</strong> desde la recepción de tu pedido para solicitar un cambio de talla, color o por otra prenda disponible de igual o mayor valor (pagando la diferencia si corresponde).
          </p>
          <ul className="space-y-2 text-xs text-surface-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-black mt-0.5 flex-shrink-0" />
              <span>La prenda debe estar completamente <strong>sin uso, sin lavar, sin perfumes ni manchas</strong> (maquillaje o desodorante).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-black mt-0.5 flex-shrink-0" />
              <span>Debe conservar todas sus <strong>etiquetas colgantes originales</strong> y empaque en buen estado.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-black mt-0.5 flex-shrink-0" />
              <span>Debes presentar tu número de orden (ej: <code>HACH-1234</code>) o comprobante de Mercado Pago.</span>
            </li>
          </ul>
        </section>

        {/* Excepciones e higiene */}
        <section className="bg-surface-50 rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <h2 className="text-xl font-serif text-black">2. Prendas con Condiciones Especiales</h2>
          </div>
          <p className="text-xs sm:text-sm text-surface-700 leading-relaxed">
            Por motivos de higiene y cuidado de nuestras clientas:
          </p>
          <ul className="space-y-2 text-xs text-surface-600 list-disc pl-5">
            <li>
              <strong>Trajes de baño / Swimwear y bodys:</strong> solo se aceptan cambios si mantienen intacto el protector higiénico original y sin señales de uso.
            </li>
            <li>
              <strong>Prendas en liquidación final o hechas a medida personalizada:</strong> solo aplican a cambio o devolución en caso de falla de fabricación.
            </li>
          </ul>
        </section>

        {/* Garantía Legal y Devoluciones */}
        <section className="bg-surface-50 rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-red-600" />
            <h2 className="text-xl font-serif text-black">3. Devoluciones y Garantía Legal (Chile)</h2>
          </div>
          <div className="space-y-3 text-xs sm:text-sm text-surface-700 leading-relaxed">
            <p>
              <strong>Derecho a Retracto (10 días):</strong> En compras online, si te arrepentiste de tu compra antes o dentro de los 10 días corridos desde que recibiste tu producto (sin haberlo usado y con su embalaje y etiquetas intactas), puedes solicitar la devolución del dinero.
            </p>
            <p>
              <strong>Garantía Legal 6x3:</strong> Conforme a la Ley del Consumidor en Chile, si una prenda presenta falla de confección o defecto de fábrica dentro de los 6 meses posteriores a la compra, tienes derecho a elegir entre el cambio del producto, la reparación gratuita o la devolución íntegra de tu dinero.
            </p>
            <p>
              <strong>Reembolsos vía Mercado Pago:</strong> Una vez recibida y revisada la prenda en nuestro taller, el reembolso se procesa directamente a través de <strong>Mercado Pago</strong> al mismo medio de pago utilizado en la compra en un plazo máximo de 5 días hábiles.
            </p>
          </div>
        </section>

        {/* Costos de envío Blue Express */}
        <section className="bg-surface-50 rounded-3xl p-6 sm:p-8 space-y-3">
          <h2 className="text-xl font-serif text-black">4. Despachos en Cambios (vía Blue Express)</h2>
          <p className="text-xs sm:text-sm text-surface-700 leading-relaxed">
            Todos los envíos de ida y vuelta se gestionan exclusivamente por <strong>Blue Express</strong>:
          </p>
          <ul className="space-y-2 text-xs text-surface-600 list-disc pl-5">
            <li>
              <strong>Por falla de fábrica o error nuestro en el envío:</strong> HACHIKO asume el 100% de los costos de retiro y nuevo despacho por Blue Express.
            </li>
            <li>
              <strong>Por cambio voluntario de talla, modelo o retracto:</strong> los costos de envío por Blue Express hacia nuestro taller y el nuevo despacho corren por cuenta de la clienta.
            </li>
          </ul>
        </section>

        {/* Paso a paso */}
        <section className="bg-black text-white rounded-3xl p-8 sm:p-10 space-y-5">
          <h2 className="text-xl sm:text-2xl font-serif font-light">
            ¿Cómo solicitar tu cambio o devolución?
          </h2>
          <ol className="space-y-2 text-xs sm:text-sm text-surface-300 list-decimal pl-5 leading-relaxed">
            <li>Escríbenos a nuestro WhatsApp con tu número de orden (<code>HACH-...</code>) y motivo del cambio.</li>
            <li>Validamos disponibilidad de stock o coordinamos la recepción y te enviamos la etiqueta o dirección de entrega Blue Express.</li>
            <li>Apenas recibamos tu prenda en el taller y verifiquemos su estado, enviamos tu nueva talla por Blue Express o emitimos el reembolso en Mercado Pago.</li>
          </ol>

          <div className="pt-2">
            <a
              href="https://wa.me/56987654321?text=Hola%20Hachiko!%20Quiero%20solicitar%20un%20cambio%20o%20devoluci%C3%B3n%20para%20mi%20orden%20"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-white hover:bg-red-600 text-black hover:text-white rounded-full text-xs font-bold uppercase tracking-widest transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Solicitar Cambio por WhatsApp</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
