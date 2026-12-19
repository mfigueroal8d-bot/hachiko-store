'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Instagram, MessageCircle, Mail, ArrowRight, Check } from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';

export function Footer() {
  const router = useRouter();
  const t = useSiteTexts();
  const [clickCount, setClickCount] = useState(0);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subFeedback, setSubFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  // Discreet admin shortcut: 3 clicks on the emblem or copyright opens /admin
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

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setSubFeedback(null);

    try {
      const res = await fetch('/api/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), source: 'footer_newsletter' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubFeedback({ text: data.error || 'Ingresa un correo válido.', isError: true });
      } else {
        setEmail('');
        setSubFeedback({
          text: data.message || '¡Gracias por suscribirte a novedades Hachiko!',
        });
      }
    } catch {
      setSubFeedback({ text: 'Error al registrar tu correo.', isError: true });
    } finally {
      setSubmitting(false);
    }
  };

  const whatsapp = t.whatsappNumber || '56976689003';
  const contactEmail = t.contactEmail || 'contactohachiko@gmail.com';
  const instagramUrl = t.instagramUrl || 'https://www.instagram.com/tiendahachiko.cl/';
  const instagramHandle = t.instagramHandle || '@tiendahachiko.cl';

  return (
    <footer className="w-full max-w-full overflow-hidden bg-[#111111] text-white/75 pt-16 pb-12 border-t border-surface-900">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Top Centered Emblem (Inspired by Palma&Co editorial footer) */}
        <div className="flex flex-col items-center text-center pb-14 border-b border-white/10">
          <div
            onClick={handleSecretAccess}
            className="relative w-10 h-10 mb-5 cursor-pointer select-none opacity-90 hover:opacity-100 transition"
            title="HACHIKO — By Daniela Durán"
          >
            <Image
              src="/logo-icon-white.png"
              alt="HACHIKO"
              fill
              className="object-contain"
            />
          </div>
          <div
            onClick={handleSecretAccess}
            className="relative h-7 w-40 cursor-pointer select-none opacity-90"
          >
            <Image
              src="/logo-white.png"
              alt="HACHIKO — By Daniela Durán"
              fill
              className="object-contain"
            />
          </div>
          {t.footerDescription && (
            <p className="text-xs text-white/50 font-light mt-4 max-w-sm">
              {t.footerDescription}
            </p>
          )}
        </div>

        {/* Main Columns */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 py-14 border-b border-white/10">
          {/* Column 1: ¿Necesitas ayuda? (Exact links requested) */}
          <div className="md:col-span-4 space-y-4">
            <h4 className="text-white font-serif text-lg font-light tracking-wide">
              ¿Necesitas ayuda?
            </h4>
            <ul className="space-y-3 text-xs font-light text-white/65">
              <li>
                <Link href="/seguimiento" className="hover:text-white transition">
                  Seguimiento de pedido
                </Link>
              </li>
              <li>
                <Link href="/contacto" className="hover:text-white transition">
                  Contacto
                </Link>
              </li>
              <li>
                <Link href="/ayuda" className="hover:text-white transition">
                  Preguntas frecuentes
                </Link>
              </li>
              <li>
                <Link href="/envios-y-pagos" className="hover:text-white transition">
                  Envíos
                </Link>
              </li>
              <li>
                <Link href="/cambios-y-devoluciones" className="hover:text-white transition">
                  Cambios y devoluciones
                </Link>
              </li>
              <li>
                <Link href="/nosotros" className="hover:text-white transition">
                  Nosotros
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Tienda */}
          <div className="md:col-span-3 space-y-4">
            <h4 className="text-white font-serif text-lg font-light tracking-wide">
              Tienda
            </h4>
            <ul className="space-y-3 text-xs font-light text-white/65">
              <li>
                <Link href="/?categoria=nuevos#catalogo" className="hover:text-white transition">
                  Nuevos ingresos
                </Link>
              </li>
              <li>
                <Link href="/?categoria=mas-vendidos#catalogo" className="hover:text-white transition">
                  Más vendidos
                </Link>
              </li>
              <li>
                <Link href="/?categoria=vestidos#catalogo" className="hover:text-white transition">
                  Vestidos
                </Link>
              </li>
              <li>
                <Link href="/?categoria=tops-poleras#catalogo" className="hover:text-white transition">
                  Tops y poleras
                </Link>
              </li>
              <li>
                <Link href="/?categoria=bikinis#catalogo" className="hover:text-white transition">
                  Bikinis
                </Link>
              </li>
              <li>
                <Link href="/?categoria=pantalones-faldas#catalogo" className="hover:text-white transition">
                  Pantalones/faldas
                </Link>
              </li>
              <li>
                <Link href="/?categoria=accesorios#catalogo" className="hover:text-white transition">
                  Accesorios
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Novedades Hachiko (Newsletter inspired by Palma&Co) */}
          <div className="md:col-span-5 space-y-4">
            <h4 className="text-white font-serif text-xl font-light tracking-wide">
              Novedades Hachiko
            </h4>
            <p className="text-xs text-white/60 font-light leading-relaxed max-w-sm">
              Inscríbete para enterarte primero de nuevos ingresos y lanzamientos.
            </p>

            <form onSubmit={handleNewsletterSubmit} className="pt-1 max-w-sm">
              <div className="flex items-center bg-white">
                <input
                  type="email"
                  required
                  placeholder="Dirección de correo electrónico"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 px-4 py-3.5 text-base sm:text-xs text-black placeholder:text-surface-400 bg-transparent focus:outline-none min-w-0"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  aria-label="Suscribirse"
                  className="px-4 py-3.5 text-black hover:opacity-60 transition disabled:opacity-40"
                >
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
              {subFeedback && (
                <p
                  className={`text-[11px] mt-2 flex items-center gap-1.5 font-light ${
                    subFeedback.isError ? 'text-red-300' : 'text-white/80'
                  }`}
                >
                  {!subFeedback.isError && <Check className="w-3.5 h-3.5" strokeWidth={1.5} />}
                  <span>{subFeedback.text}</span>
                </p>
              )}
            </form>

            {/* Official Direct Channels */}
            <div className="pt-4 space-y-1.5 text-[11px] text-white/50 font-light">
              <p>
                Instagram:{' '}
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white/80 hover:text-white transition"
                >
                  {instagramHandle}
                </a>
              </p>
              <p>
                Correo:{' '}
                <a
                  href={`mailto:${contactEmail}`}
                  className="text-white/80 hover:text-white transition"
                >
                  {contactEmail}
                </a>
              </p>
              <p>
                WhatsApp:{' '}
                <a
                  href={`https://wa.me/${whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white/80 hover:text-white transition"
                >
                  +{whatsapp}
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Minimal Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-white/45 font-light">
          <p
            onClick={handleSecretAccess}
            className="cursor-default select-none hover:text-white/65 transition"
          >
            © {new Date().getFullYear()} HACHIKO — By Daniela Durán. Todos los derechos reservados.
          </p>

          <div className="flex items-center gap-4">
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram Hachiko"
              className="text-white/65 hover:text-white transition"
            >
              <Instagram className="w-4 h-4" strokeWidth={1.5} />
            </a>
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp Hachiko"
              className="text-white/65 hover:text-white transition"
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
            </a>
            <a
              href={`mailto:${contactEmail}`}
              aria-label="Correo Hachiko"
              className="text-white/65 hover:text-white transition"
            >
              <Mail className="w-4 h-4" strokeWidth={1.5} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
