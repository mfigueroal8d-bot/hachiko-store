'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import {
  BLUE_EXPRESS_TARIFF_SUMMARY,
  FREE_SHIPPING_THRESHOLD,
} from '@/data/chile-regions';
import { formatCLP } from '@/lib/formatters';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { DEFAULT_SHIPPING_POLICY_TEXT } from '@/lib/default-policies';

function renderFormattedPolicy(rawText: string) {
  const blocks = rawText
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, idx) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length === 1 && /^\d+\.\s+/.test(lines[0])) {
      return (
        <h2
          key={idx}
          className="text-xl sm:text-2xl font-serif font-medium text-black pt-6 border-t border-surface-200"
        >
          {lines[0]}
        </h2>
      );
    }

    const isBulletBlock = lines.every((l) => l.startsWith('•') || l.startsWith('- '));
    if (isBulletBlock) {
      return (
        <ul key={idx} className="list-disc pl-5 space-y-2.5 text-sm text-surface-700 leading-[1.85]">
          {lines.map((line, i) => (
            <li key={i}>{line.replace(/^[•-]\s*/, '')}</li>
          ))}
        </ul>
      );
    }

    return (
      <div key={idx} className="space-y-3 text-sm text-surface-700 leading-[1.85]">
        {lines.map((line, i) =>
          line.startsWith('•') || line.startsWith('- ') ? (
            <p key={i} className="pl-4 relative">
              <span className="absolute left-0">•</span>
              {line.replace(/^[•-]\s*/, '')}
            </p>
          ) : (
            <p key={i}>{line}</p>
          )
        )}
      </div>
    );
  });
}

export default function EnviosYPagosPage() {
  const t = useSiteTexts();
  const policyText = (t.shippingPolicyText || DEFAULT_SHIPPING_POLICY_TEXT).trim();
  const whatsapp = t.whatsappNumber || '56976689003';
  const email = t.contactEmail || 'contactohachiko@gmail.com';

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
          HACHIKO — By Daniela Durán
        </p>
        <h1 className="text-3xl sm:text-5xl font-serif font-medium text-black tracking-wide uppercase">
          Políticas de Envío y Entrega
        </h1>
      </header>

      <div id="despacho" className="space-y-6 scroll-mt-24">
        {renderFormattedPolicy(policyText)}

        {/* Official Blue Express Reference Tariff Table (XS hasta 500 g) */}
        <section className="space-y-4 pt-8 border-t border-surface-200">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl sm:text-2xl font-serif font-medium text-black">
              Tarifas referenciales Blue Express
            </h2>
            <span className="text-[11px] uppercase tracking-[0.18em] text-black font-semibold">
              Envío gratis desde {formatCLP(FREE_SHIPPING_THRESHOLD)}
            </span>
          </div>

          <div className="border border-surface-200 bg-ivory px-5 py-3 overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead className="border-b border-surface-300 text-[10px] uppercase tracking-[0.18em] text-black">
                <tr>
                  <th className="py-3 pr-4 font-semibold">Destino</th>
                  <th className="py-3 pl-4 font-semibold text-right">XS hasta 500 g</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-200">
                {BLUE_EXPRESS_TARIFF_SUMMARY.map((row) => (
                  <tr key={row.destination}>
                    <td className="py-3 pr-4 text-black font-medium">{row.destination}</td>
                    <td className="py-3 pl-4 text-right font-mono font-semibold text-black">
                      {formatCLP(row.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Medios de pago */}
        <section id="pagos" className="space-y-4 scroll-mt-24 pt-8 border-t border-surface-200">
          <h2 className="text-xl sm:text-2xl font-serif font-medium text-black">
            Medios de pago
          </h2>
          <p className="text-sm text-surface-700 leading-[1.85]">
            Todos los pagos en nuestra tienda se procesan de forma segura a través de{' '}
            <strong className="font-semibold text-black">Mercado Pago Chile</strong>, con tarjetas de crédito, débito / Redcompra o saldo en tu cuenta Mercado Pago.
          </p>
          <p className="text-xs text-surface-600">
            ¿Tienes alguna consulta sobre tu despacho o pago? Escríbenos a{' '}
            <a href={`mailto:${email}`} className="text-black underline underline-offset-4 font-medium">
              {email}
            </a>{' '}
            o por{' '}
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-black underline underline-offset-4 font-medium"
            >
              WhatsApp (+{whatsapp})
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
            className="px-6 py-3 border border-black hover:bg-black hover:text-white text-black text-[11px] uppercase tracking-[0.2em] transition"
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
