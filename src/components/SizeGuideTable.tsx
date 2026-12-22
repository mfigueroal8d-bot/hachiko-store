'use client';

import React from 'react';
import {
  HACHIKO_SIZE_GUIDE_SUBTITLE,
  HACHIKO_SIZE_GUIDE_ROWS,
  HACHIKO_SIZE_TIPS,
  HACHIKO_FABRIC_NOTE,
  HACHIKO_BETWEEN_SIZES_NOTE,
} from '@/data/size-guide';

function GarmentTipIcon({ kind }: { kind: 'top' | 'bottom' | 'onepiece' }) {
  if (kind === 'top') {
    return (
      <svg
        viewBox="0 0 48 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-9 h-8 mx-auto text-black"
        aria-hidden="true"
      >
        <path d="M13 6 L13 13" />
        <path d="M35 6 L35 13" />
        <path d="M13 13 L5 29 C11 32 19 31 23 26 C24 25 24 25 25 26 C29 31 37 32 43 29 L35 13 L25 24 L23 24 L13 13 Z" />
      </svg>
    );
  }

  if (kind === 'bottom') {
    return (
      <svg
        viewBox="0 0 48 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-9 h-8 mx-auto text-black"
        aria-hidden="true"
      >
        <path d="M6 12 C15 15 33 15 42 12 L40 16 C34 19 30 24 28 32 L20 32 C18 24 14 19 8 16 Z" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-9 h-9 mx-auto text-black"
      aria-hidden="true"
    >
      <path d="M17 5 L17 12 C17 16 31 16 31 12 L31 5" />
      <path d="M17 5 L13 14 C12 20 14 26 12 31 C15 33 19 36 21 43 L27 43 C29 36 33 33 36 31 C34 26 36 20 35 14 L31 5" />
    </svg>
  );
}

interface SizeGuideTableProps {
  compact?: boolean;
  whatsappNumber?: string;
}

export function SizeGuideTable({ compact = false, whatsappNumber }: SizeGuideTableProps) {
  return (
    <div className={`bg-[#FAF6EE] border border-surface-300 text-black ${compact ? 'p-4 sm:p-6' : 'p-6 sm:p-10'}`}>
      {/* Editorial Header */}
      <div className="text-center pb-4 border-b border-black/20">
        <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.28em] text-black font-semibold">
          HACHIKO
        </p>
        <h3 className={`${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'} font-serif italic font-medium text-black mt-1`}>
          Guía de tallas
        </h3>
        <p className="text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-black/80 font-semibold mt-3 pt-2.5 border-t border-black/15">
          {HACHIKO_SIZE_GUIDE_SUBTITLE}
        </p>
      </div>

      {/* Exact Measurements Table */}
      <div className="overflow-x-auto py-3">
        <table className="w-full text-center border-collapse">
          <thead>
            <tr className="border-b border-black/25 text-[11px] sm:text-xs font-bold text-black">
              <th className="py-2.5 px-2">Talla</th>
              <th className="py-2.5 px-2">Jeans CL</th>
              <th className="py-2.5 px-2">Busto</th>
              <th className="py-2.5 px-2">Cintura</th>
              <th className="py-2.5 px-2">Cadera</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10 text-xs sm:text-[13px] text-black">
            {HACHIKO_SIZE_GUIDE_ROWS.map((row) => (
              <tr key={row.size} className="hover:bg-black/[0.03] transition">
                <td className="py-2.5 px-2 font-bold">{row.size}</td>
                <td className="py-2.5 px-2 whitespace-nowrap">{row.jeansCL}</td>
                <td className="py-2.5 px-2 whitespace-nowrap">{row.bust}</td>
                <td className="py-2.5 px-2 whitespace-nowrap">{row.waist}</td>
                <td className="py-2.5 px-2 whitespace-nowrap">{row.hip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 3 Visual Garment Tips */}
      <div className="grid grid-cols-3 divide-x divide-black/15 border-y border-black/20 py-4 my-2 text-center">
        {HACHIKO_SIZE_TIPS.map((tip) => (
          <div key={tip.key} className="px-2 sm:px-4 space-y-1.5">
            <GarmentTipIcon kind={tip.key} />
            <p className="text-[11px] sm:text-xs leading-snug text-black">
              <strong className="font-bold block">{tip.title}</strong>
              <span className="text-black/85">{tip.description}</span>
            </p>
          </div>
        ))}
      </div>

      {/* Lycra DuPont Note */}
      <p className="text-center text-xs sm:text-[13px] font-serif italic text-black leading-relaxed py-3.5 border-b border-black/15 px-2">
        {HACHIKO_FABRIC_NOTE}
      </p>

      {/* Between Sizes Guidance */}
      <p className="text-center text-[11px] sm:text-xs text-black/90 leading-relaxed pt-3.5 px-2">
        {HACHIKO_BETWEEN_SIZES_NOTE}
      </p>

      {whatsappNumber && (
        <p className="text-center text-[11px] text-black/75 pt-3 mt-3 border-t border-black/10">
          ¿Dudas con tu talla? Escríbenos por{' '}
          <a
            href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
              'Hola Hachiko! Necesito ayuda para elegir mi talla.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-black font-semibold underline underline-offset-4 hover:opacity-70"
          >
            WhatsApp
          </a>{' '}
          y te ayudamos a elegir.
        </p>
      )}
    </div>
  );
}
