import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Truck, CreditCard, ShieldCheck, Clock, MapPin, CheckCircle2 } from 'lucide-react';
import { CHILE_REGIONS, FREE_SHIPPING_THRESHOLD } from '@/data/chile-regions';
import { formatCLP } from '@/lib/formatters';

export default function EnviosYPagosPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs text-surface-500 hover:text-black font-semibold transition mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Volver a la tienda</span>
      </Link>

      <div className="max-w-2xl mb-14">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-red-600">
          Información Oficial
        </span>
        <h1 className="text-3xl sm:text-5xl font-serif font-light text-black mt-2 mb-4">
          Pagos & Despacho
        </h1>
        <p className="text-sm text-surface-600 leading-relaxed">
          En HACHIKO trabajamos exclusivamente con <strong>Mercado Pago</strong> para proteger tus compras y despachamos a todo Chile únicamente mediante <strong>Blue Express</strong>.
        </p>
      </div>

      {/* SECTION 1: PAGO POR MERCADO PAGO */}
      <section id="pagos" className="mb-16 scroll-mt-28">
        <div className="bg-surface-50 rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-black text-white flex items-center justify-center flex-shrink-0">
              <CreditCard className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <h2 className="text-2xl font-serif text-black">Pago por Mercado Pago</h2>
              <p className="text-xs text-surface-500">
                Pasarela oficial encriptada en Pesos Chilenos (CLP)
              </p>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-surface-700 leading-relaxed">
            Todos los pagos en nuestra tienda se procesan directamente a través de <strong>Mercado Pago Chile</strong>, garantizando encriptación SSL de extremo a extremo y protección ante fraudes. Nunca almacenamos datos de tus tarjetas en nuestros servidores.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl">
              <h3 className="text-xs font-bold uppercase tracking-wider text-black mb-1.5">
                Tarjetas de Crédito
              </h3>
              <p className="text-xs text-surface-600 leading-relaxed">
                Visa, Mastercard, American Express y Diners. Hasta <strong>6 cuotas sin interés</strong> según promociones vigentes de tu banco.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl">
              <h3 className="text-xs font-bold uppercase tracking-wider text-black mb-1.5">
                Débito / Redcompra
              </h3>
              <p className="text-xs text-surface-600 leading-relaxed">
                Paga al instante con tu CuentaRUT, BancoEstado o tarjeta de débito de cualquier banco chileno dentro de Mercado Pago.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl">
              <h3 className="text-xs font-bold uppercase tracking-wider text-black mb-1.5">
                Dinero en Mercado Pago
              </h3>
              <p className="text-xs text-surface-600 leading-relaxed">
                Usa el saldo disponible en tu cuenta Mercado Pago con confirmación inmediata de tu pedido.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-surface-600 pt-2">
            <ShieldCheck className="w-4 h-4 text-black flex-shrink-0" />
            <span>Recibirás el comprobante oficial de Mercado Pago y confirmación de HACHIKO en tu correo electrónico.</span>
          </div>
        </div>
      </section>

      {/* SECTION 2: ENVÍOS SOLO POR BLUE EXPRESS */}
      <section id="despacho" className="mb-16 scroll-mt-28">
        <div className="bg-black text-white rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-white text-black flex items-center justify-center flex-shrink-0">
                <Truck className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h2 className="text-2xl font-serif text-white">Envíos solo por Blue Express</h2>
                <p className="text-xs text-surface-400">
                  Cobertura nacional en todas las regiones de Chile
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-red-600 text-white text-xs font-bold uppercase tracking-wider self-start">
              Envío Gratis desde {formatCLP(FREE_SHIPPING_THRESHOLD)}
            </span>
          </div>

          <p className="text-xs sm:text-sm text-surface-300 leading-relaxed">
            Para asegurar la mejor trazabilidad y puntualidad, realizamos todos nuestros envíos <strong>exclusivamente por Blue Express</strong> (a domicilio o retiro en sucursales / Puntos Blue Express).
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="bg-surface-900 p-5 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 font-bold text-white uppercase tracking-wider">
                <Clock className="w-4 h-4 text-red-500" />
                <span>Plazos de Preparación y Entrega</span>
              </div>
              <ul className="space-y-1.5 text-surface-300 leading-relaxed">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-red-500 mt-0.5 flex-shrink-0" />
                  <span><strong>Preparación en taller:</strong> 24 a 48 horas hábiles desde la confirmación del pago.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-red-500 mt-0.5 flex-shrink-0" />
                  <span><strong>Región Metropolitana:</strong> 1 a 2 días hábiles vía Blue Express.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-red-500 mt-0.5 flex-shrink-0" />
                  <span><strong>Otras regiones:</strong> 2 a 4 días hábiles (zonas extremas 4 a 6 días hábiles).</span>
                </li>
              </ul>
            </div>

            <div className="bg-surface-900 p-5 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 font-bold text-white uppercase tracking-wider">
                <MapPin className="w-4 h-4 text-red-500" />
                <span>Seguimiento de tu Pedido</span>
              </div>
              <p className="text-surface-300 leading-relaxed">
                Apenas entregamos tu paquete a Blue Express, te enviamos tu número de seguimiento (OT) por correo y/o WhatsApp para que revises en tiempo real el estado de tu despacho hasta llegar a tus manos.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: TARIFAS POR REGIÓN */}
      <section className="mb-12">
        <h3 className="text-xl font-serif text-black mb-2">Tarifas Blue Express por Región</h3>
        <p className="text-xs text-surface-500 mb-5">
          El costo se calcula automáticamente al seleccionar tu región y comuna en el checkout. Recuerda que compras desde {formatCLP(FREE_SHIPPING_THRESHOLD)} tienen despacho gratis.
        </p>

        <div className="bg-surface-50 rounded-2xl p-4 sm:p-6 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-black font-bold uppercase border-b border-surface-200">
              <tr>
                <th className="py-3 pr-4">Región</th>
                <th className="py-3 px-4">Tarifa Blue Express</th>
                <th className="py-3 pl-4">Sobre {formatCLP(FREE_SHIPPING_THRESHOLD)}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-200/70">
              {CHILE_REGIONS.map((region) => (
                <tr key={region.id}>
                  <td className="py-2.5 pr-4 font-medium text-black">{region.name}</td>
                  <td className="py-2.5 px-4 text-surface-700 font-mono">
                    {formatCLP(region.baseShippingCost)}
                  </td>
                  <td className="py-2.5 pl-4 text-red-600 font-bold uppercase text-[11px]">
                    Gratis
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/cambios-y-devoluciones"
          className="px-6 py-3 bg-surface-100 hover:bg-black hover:text-white text-black rounded-full text-xs font-bold uppercase tracking-wider transition"
        >
          Ver Políticas de Cambios & Devoluciones
        </Link>
        <Link
          href="/#catalogo"
          className="px-6 py-3 bg-black hover:bg-red-600 text-white rounded-full text-xs font-bold uppercase tracking-wider transition"
        >
          Explorar Catálogo
        </Link>
      </div>
    </div>
  );
}
