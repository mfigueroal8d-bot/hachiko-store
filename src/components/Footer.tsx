'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Instagram, MessageCircle, Lock, Truck, CreditCard } from 'lucide-react';

export function Footer() {
  const router = useRouter();
  const [clickCount, setClickCount] = useState(0);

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
              Moda de autor chilena. Diseñado y confeccionado éticamente en Chile.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-full bg-surface-900 hover:bg-white hover:text-black text-white flex items-center justify-center transition"
                aria-label="Instagram Hachiko"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://wa.me/56987654321"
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
              <li><Link href="/#vestidos" className="hover:text-white transition">Vestidos</Link></li>
              <li><Link href="/#tops-corsets" className="hover:text-white transition">Corsets & Tops</Link></li>
              <li><Link href="/#swimwear" className="hover:text-white transition">Swimwear</Link></li>
              <li><Link href="/#calzado" className="hover:text-white transition">Calzado en Cuero</Link></li>
              <li><Link href="/#outfit-inspo" className="hover:text-white transition">Shop The Look</Link></li>
            </ul>
          </div>

          {/* Ayuda & Políticas */}
          <div>
            <h4 className="text-white font-bold uppercase tracking-wider text-xs mb-4">
              Ayuda
            </h4>
            <ul className="space-y-2.5 text-surface-400 font-medium">
              <li><Link href="/checkout" className="hover:text-white transition">Tu Pedido</Link></li>
              <li><Link href="/#catalogo" className="hover:text-white transition">Guía de Tallas</Link></li>
              <li><Link href="/#catalogo" className="hover:text-white transition">Envíos a todo Chile</Link></li>
              <li><Link href="/#catalogo" className="hover:text-white transition">Garantía y Cambios (30 días)</Link></li>
            </ul>
          </div>

          {/* Pagos & Seguridad */}
          <div>
            <h4 className="text-white font-bold uppercase tracking-wider text-xs mb-4">
              Pagos & Despacho
            </h4>
            <div className="space-y-2.5 text-surface-400 text-xs">
              <div className="flex items-center gap-2 text-surface-300">
                <CreditCard className="w-3.5 h-3.5 text-white" />
                <span>Mercado Pago • Webpay • Cuotas sin interés</span>
              </div>
              <div className="flex items-center gap-2 text-surface-300">
                <Truck className="w-3.5 h-3.5 text-white" />
                <span>Blue Express • Starken • Chilexpress</span>
              </div>
              <div className="flex items-center gap-2 text-surface-300">
                <Lock className="w-3.5 h-3.5 text-white" />
                <span>Transacción segura y encriptada SSL</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Credits (Without RUT, cleanly framed) */}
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
