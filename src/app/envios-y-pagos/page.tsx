import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { CHILE_REGIONS } from '@/data/chile-regions';
import { formatCLP } from '@/lib/formatters';

export default function EnviosYPagosPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-6 lg:px-8 py-14 sm:py-24">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-surface-400 hover:text-black transition mb-10"
      >
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
        <span>Volver a la tienda</span>
      </Link>

      {/* Editorial Header inspired by Palma&Co POLÍTICA DE ENVÍO */}
      <header className="text-center mb-14">
        <h1 className="text-3xl sm:text-5xl font-serif font-light text-black tracking-wide uppercase">
          Política de Envío
        </h1>
      </header>

      <div className="space-y-12 text-sm text-surface-700 font-light leading-[1.85]">
        <div className="space-y-4">
          <p>
            En HACHIKO trabajamos para que tu experiencia de compra sea tan especial como nuestras prendas. Cada pedido es preparado cuidadosamente para que recibas tus piezas en perfectas condiciones.
          </p>
          <p>
            A continuación, encontrarás nuestra política de envíos, despachos y medios de pago.
          </p>
        </div>

        {/* 1. Cobertura de envíos */}
        <section id="despacho" className="space-y-4 scroll-mt-24 pt-6 border-t border-surface-200">
          <h2 className="text-xl sm:text-2xl font-serif font-normal text-black">
            1. Cobertura de envíos
          </h2>
          <p>
            Realizamos envíos a todo Chile continental a través de <strong className="font-medium text-black">Blue Express</strong>.
          </p>
          <p>
            Por el momento, no realizamos despachos internacionales ni a territorios insulares o zonas que no cuenten con cobertura de los operadores logísticos disponibles.
          </p>
          <p>
            La disponibilidad del despacho dependerá de la cobertura de la empresa de transporte para la dirección ingresada al momento de la compra.
          </p>
        </section>

        {/* 2. Plazos de preparación y despacho */}
        <section className="space-y-4 pt-6 border-t border-surface-200">
          <h2 className="text-xl sm:text-2xl font-serif font-normal text-black">
            2. Plazos de preparación y despacho
          </h2>
          <p>Los pedidos serán preparados una vez confirmado el pago.</p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong className="font-medium text-black">Preparación del pedido:</strong> entre 2 y 3 días hábiles.
            </li>
            <li>
              <strong className="font-medium text-black">Despachos:</strong> se realizan de lunes a viernes, excepto festivos.
            </li>
            <li>
              <strong className="font-medium text-black">Plazo de entrega en Santiago:</strong> entre 2 y 4 días hábiles desde el despacho.
            </li>
            <li>
              <strong className="font-medium text-black">Plazo de entrega a regiones:</strong> entre 3 y 7 días hábiles desde el despacho.
            </li>
          </ul>
          <p className="text-xs text-surface-500">
            Una vez entregado tu paquete a Blue Express, te compartiremos tu número de seguimiento para que puedas revisar el estado de tu despacho en todo momento.
          </p>
        </section>

        {/* 3. Tarifas por región */}
        <section className="space-y-4 pt-6 border-t border-surface-200">
          <h2 className="text-xl sm:text-2xl font-serif font-normal text-black">
            3. Tarifas de envío por región
          </h2>
          <p className="text-xs text-surface-500">
            El valor del despacho por Blue Express se calcula automáticamente al seleccionar tu región y comuna en el checkout. También puedes elegir la opción <strong className="font-medium text-black">Envío por pagar en destino</strong> para cancelar el despacho directamente a Blue Express al recibir tu pedido.
          </p>

          <div className="border border-surface-200 bg-ivory/60 px-5 py-3 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-surface-200 text-[10px] uppercase tracking-[0.18em] text-surface-500">
                <tr>
                  <th className="py-3 pr-4 font-medium">Región</th>
                  <th className="py-3 pl-4 font-medium text-right">Tarifa Blue Express</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-200/70">
                {CHILE_REGIONS.map((region) => (
                  <tr key={region.id}>
                    <td className="py-2.5 pr-4 text-black">{region.name}</td>
                    <td className="py-2.5 pl-4 text-right font-mono text-surface-700">
                      {formatCLP(region.baseShippingCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. Medios de pago */}
        <section id="pagos" className="space-y-4 scroll-mt-24 pt-6 border-t border-surface-200">
          <h2 className="text-xl sm:text-2xl font-serif font-normal text-black">
            4. Medios de pago
          </h2>
          <p>
            Todos los pagos en nuestra tienda se procesan de forma segura a través de <strong className="font-medium text-black">Mercado Pago Chile</strong>, con tarjetas de crédito, débito / Redcompra o saldo en tu cuenta Mercado Pago.
          </p>
          <p className="text-xs text-surface-500">
            Si tienes alguna consulta sobre tu despacho o pago, escríbenos a{' '}
            <a href="mailto:contactohachiko@gmail.com" className="text-black underline underline-offset-4">
              contactohachiko@gmail.com
            </a>{' '}
            o por{' '}
            <a
              href="https://wa.me/56976689003"
              target="_blank"
              rel="noopener noreferrer"
              className="text-black underline underline-offset-4"
            >
              WhatsApp (+56 9 7668 9003)
            </a>
            .
          </p>
        </section>

        <div className="pt-8 border-t border-surface-200 flex flex-wrap gap-4">
          <Link
            href="/seguimiento"
            className="px-6 py-3 bg-black hover:bg-surface-800 text-white text-[11px] uppercase tracking-[0.2em] transition"
          >
            Seguir mi pedido
          </Link>
          <Link
            href="/cambios-y-devoluciones"
            className="px-6 py-3 border border-surface-300 hover:border-black text-black text-[11px] uppercase tracking-[0.2em] transition"
          >
            Cambios y devoluciones
          </Link>
          <Link
            href="/#catalogo"
            className="px-6 py-3 border border-surface-300 hover:border-black text-black text-[11px] uppercase tracking-[0.2em] transition"
          >
            Ver tienda
          </Link>
        </div>
      </div>
    </div>
  );
}
