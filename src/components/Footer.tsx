'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Instagram, MessageCircle, Lock, Truck, CreditCard, RefreshCw } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

export function Footer() {
  const router = useRouter();
  const [clickCount, setClickCount] = useState(0);
  const t = useSiteTexts();

  // Discreet secret access: 3 clicks on the brand logo or copyright opens /admin
  const handleSecretAccess = () => {
    const next = clickCount + 1;
    if (next >= 3) {
      router.push('/admin');
      setClickCount(0);
    } else {
      setClickCount(next);
      setTimeout(() => setClickCount(0), 1500);
    }
  };

  return (
    <footer className="bg-black text-surface-400 pt-16 pb-12 border-t border-surface-900 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-surface-900">
          {/* Brand Info & Social */}
          <div className="space-y-4">
            <div
              onClick={handleSecretAccess}
              className="relative h-14 w-56 filter invert opacity-95 cursor-pointer select-none"
              title="HACHIKO — By Daniela Durán"
            >
              <Image src="/logo-white.png" alt="HACHIKO" fill className="object-contain" />
            </div>
            <p className="text-surface-400 text-xs leading-relaxed max-w-xs font-light">
              {t.footerDescription}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <a
                href={t.instagramUrl || 'https://instagram.com'}
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-full bg-surface-900 hover:bg-white hover:text-black text-white flex items-center justify-center transition"
                aria-label="Instagram Hachiko"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={`https://wa.me/${t.whatsappNumber || '56987654321'}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-full bg-surface-900 hover:bg-white hover:text-black text-white flex items-center justify-center transition"
                aria-label="WhatsApp Hachiko"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Colecciones */}
          <div>
            <h4 className="text-white font-bold uppercase tracking-wider text-xs mb-4">
              Colecciones
            </h4>
            <ul className="space-y-2.5 text-surface-400 font-medium">
              <li><Link href="/#catalogo" className="hover:text-white transition">Todo el Catálogo</Link></li>
              <li><Link href="/#catalogo" className="hover:text-white transition">Vestidos</Link></li>
              <li><Link href="/#catalogo" className="hover:text-white transition">Corsets & Tops</Link></li>
              <li><Link href="/#catalogo" className="hover:text-white transition">Swimwear</Link></li>
              <li><Link href="/#outfit-inspo" className="hover:text-white transition">Shop The Look</Link></li>
            </ul>
          </div>

          {/* Ayuda */}
          <div>
            <h4 className="text-white font-bold uppercase tracking-wider text-xs mb-4">
              Ayuda
            </h4>
            <ul className="space-y-2.5 text-surface-400 font-medium">
              <li><Link href="/ayuda" className="hover:text-white transition">Centro de Ayuda</Link></li>
              <li><Link href="/ayuda#tallas" className="hover:text-white transition">Guía de Tallas (cm)</Link></li>
              <li><Link href="/envios-y-pagos#despacho" className="hover:text-white transition">Envíos solo por Blue Express</Link></li>
              <li><Link href="/envios-y-pagos#pagos" className="hover:text-white transition">Pago por Mercado Pago</Link></li>
              <li><Link href="/cambios-y-devoluciones" className="hover:text-white transition">Políticas de Cambios & Devoluciones</Link></li>
            </ul>
          </div>

          {/* Pagos & Despacho */}
          <div>
            <h4 className="text-white font-bold uppercase tracking-wider text-xs mb-4">
              Pagos & Despacho
            </h4>
            <div className="space-y-3 text-surface-400 text-xs">
              <Link href="/envios-y-pagos#pagos" className="flex items-center gap-2 text-surface-300 hover:text-white transition">
                <CreditCard className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                <span>Pago por Mercado Pago</span>
              </Link>
              <Link href="/envios-y-pagos#despacho" className="flex items-center gap-2 text-surface-300 hover:text-white transition">
                <Truck className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                <span>Envíos solo por Blue Express</span>
              </Link>
              <Link href="/cambios-y-devoluciones" className="flex items-center gap-2 text-surface-300 hover:text-white transition">
                <RefreshCw className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                <span>Políticas de Cambios & Devoluciones</span>
              </Link>
              <div className="flex items-center gap-2 text-surface-400 pt-1">
                <Lock className="w-3.5 h-3.5 text-white flex-shrink-0" />
                <span>Compra segura y encriptada SSL</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Credits */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-surface-500 text-[11px] gap-3">
          <p
            onClick={handleSecretAccess}
            className="cursor-default select-none hover:text-surface-400 transition"
          >
            © {new Date().getFullYear()} HACHIKO — By Daniela Durán. Todos los derechos reservados.
          </p>
          <p className="text-surface-500">
            Chile • Diseño de autor
          </p>
        </div>
      </div>
    </footer>
  );
}
