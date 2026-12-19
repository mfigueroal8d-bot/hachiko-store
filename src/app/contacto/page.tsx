'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Instagram, Mail, MessageCircle, ArrowUpRight } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

export default function ContactoPage() {
  const t = useSiteTexts();
  const whatsapp = t.whatsappNumber || '56976689003';
  const email = t.contactEmail || 'contactohachiko@gmail.com';
  const instagramUrl = t.instagramUrl || 'https://www.instagram.com/tiendahachiko.cl/';
  const instagramHandle = t.instagramHandle || '@tiendahachiko.cl';

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-6 lg:px-8 py-14 sm:py-24">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-surface-400 hover:text-black transition mb-10"
      >
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
        <span>Volver a la tienda</span>
      </Link>

      <div className="text-center mb-14">
        <p className="text-[10px] uppercase tracking-[0.26em] text-surface-400 mb-3">
          HACHIKO — Atención al cliente
        </p>
        <h1 className="text-4xl sm:text-5xl font-serif font-light text-black tracking-wide">
          CONTACTO
        </h1>
        <p className="text-xs sm:text-sm text-surface-500 font-light mt-4 max-w-md mx-auto leading-relaxed">
          ¿Tienes dudas sobre tallas, tu pedido o disponibilidad? Escríbenos por cualquiera de nuestros canales oficiales.
        </p>
      </div>

      {/* Contact Channels */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-16">
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group bg-ivory border border-surface-200 p-7 flex flex-col justify-between hover:border-black transition"
        >
          <div className="flex items-center justify-between mb-6">
            <Instagram className="w-5 h-5 text-black" strokeWidth={1.4} />
            <ArrowUpRight className="w-4 h-4 text-surface-400 group-hover:text-black transition" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-surface-400 mb-1">
              Instagram
            </p>
            <p className="text-sm font-medium text-black">{instagramHandle.replace(/^@/, '')}</p>
          </div>
        </a>

        <a
          href={`mailto:${email}`}
          className="group bg-ivory border border-surface-200 p-7 flex flex-col justify-between hover:border-black transition"
        >
          <div className="flex items-center justify-between mb-6">
            <Mail className="w-5 h-5 text-black" strokeWidth={1.4} />
            <ArrowUpRight className="w-4 h-4 text-surface-400 group-hover:text-black transition" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-surface-400 mb-1">
              Correo
            </p>
            <p className="text-xs sm:text-sm font-medium text-black break-all">{email}</p>
          </div>
        </a>

        <a
          href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola Hachiko! Tengo una consulta.')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="group bg-ivory border border-surface-200 p-7 flex flex-col justify-between hover:border-black transition"
        >
          <div className="flex items-center justify-between mb-6">
            <MessageCircle className="w-5 h-5 text-black" strokeWidth={1.4} />
            <ArrowUpRight className="w-4 h-4 text-surface-400 group-hover:text-black transition" strokeWidth={1.5} />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-surface-400 mb-1">
              WhatsApp
            </p>
            <p className="text-sm font-medium text-black">+{whatsapp}</p>
          </div>
        </a>
      </div>

      {/* Useful Information Links */}
      <div className="border-t border-surface-200 pt-10">
        <p className="text-[10px] uppercase tracking-[0.24em] text-surface-400 mb-5 text-center">
          Información útil
        </p>
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-xs text-surface-600">
          <Link href="/envios-y-pagos" className="hover:text-black underline underline-offset-4">
            Política de envíos
          </Link>
          <Link href="/cambios-y-devoluciones" className="hover:text-black underline underline-offset-4">
            Cambios y devoluciones
          </Link>
          <Link href="/ayuda" className="hover:text-black underline underline-offset-4">
            Preguntas frecuentes
          </Link>
          <Link href="/nosotros" className="hover:text-black underline underline-offset-4">
            Nosotros
          </Link>
        </div>
      </div>
    </div>
  );
}
