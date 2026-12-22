'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { DEFAULT_RETURNS_POLICY_TEXT } from '@/lib/default-policies';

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

export default function CambiosYDevolucionesPage() {
  const t = useSiteTexts();
  const whatsapp = t.whatsappNumber || '56976689003';
  const email = t.contactEmail || 'contactohachiko@gmail.com';
  const policyText = (t.returnsPolicyText || DEFAULT_RETURNS_POLICY_TEXT).trim();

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
          Cambios y Devoluciones
        </h1>
      </header>

      <div className="space-y-6">
        {renderFormattedPolicy(policyText)}

        {/* Direct Contact Box */}
        <section className="bg-ivory border border-surface-200 p-8 sm:p-10 space-y-5 mt-10">
          <h2 className="text-2xl font-serif font-medium text-black">
            ¿Necesitas gestionar un cambio?
          </h2>
          <p className="text-xs sm:text-sm text-surface-700 leading-relaxed">
            Escríbenos por Instagram, WhatsApp o correo electrónico indicando tu nombre, número de pedido (<code className="font-mono text-black font-semibold">HACH-...</code>), motivo, fotos por delante y por detrás y la talla o modelo deseado.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola Hachiko! Quiero solicitar un cambio para mi pedido ')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3 bg-black hover:bg-surface-800 text-white text-[11px] uppercase tracking-[0.2em] transition"
            >
              Escribir por WhatsApp
            </a>
            <a
              href={`mailto:${email}?subject=${encodeURIComponent('Solicitud de cambio o devolución — Hachiko')}`}
              className="px-6 py-3 border border-black hover:bg-black hover:text-white text-black text-[11px] uppercase tracking-[0.2em] transition"
            >
              Enviar correo
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
