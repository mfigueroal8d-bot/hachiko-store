'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { SiteTexts } from '@/types';
import {
  DEFAULT_FAQ_ITEMS,
  DEFAULT_RETURNS_POLICY_TEXT,
  DEFAULT_SHIPPING_POLICY_TEXT,
} from '@/lib/default-policies';

const FALLBACK_TEXTS: SiteTexts = {
  announcements: [
    'ENVÍO GRATIS POR COMPRAS DESDE $69.990 · BLUE EXPRESS',
    'RETIRO GRATIS EN CONCEPCIÓN (ESPACIO HUELLAS) · DELIVERY GRATIS ARAUCO',
    '10% DE DESCUENTO EN TU PRIMERA COMPRA',
    'PAGO SEGURO CON MERCADO PAGO',
  ],
  heroTag: 'HACHIKO — BY DANIELA DURÁN',
  heroTitleLine1: 'Esenciales que',
  heroTitleLine2: 'hablan por ti.',
  heroSubtitle:
    'Moda femenina de estética minimalista y atemporal. Confección nacional pensada con dedicación en cada detalle.',
  heroPrimaryCta: 'Nuevos ingresos',
  heroSecondaryCta: 'Ver tienda',
  heroImageUrl: '',
  marqueeItems: [
    'ENVÍO GRATIS DESDE $69.990 · BLUE EXPRESS',
    'RETIRO ESPACIO HUELLAS CONCEPCIÓN',
    'DELIVERY GRATUITO ARAUCO FINES DE SEMANA',
    'PAGO SEGURO CON MERCADO PAGO',
  ],
  catalogTag: 'Colección',
  catalogTitle: 'Tienda',
  catalogSubtitle:
    'Prendas y accesorios elegidos por su calce, caída y versatilidad.',
  storySubtitle: 'Founder’s Note',
  storyTitleLine1: 'Nuestra',
  storyTitleLine2: 'historia',
  storyParagraph:
    'Hachiko nace de la visión de Daniela Durán: crear una tienda de moda femenina minimalista, auténtica y cercana, donde cada prenda acompañe tu estilo natural con elegancia sin excesos.',
  storyParagraph2:
    'Lo que comenzó como un proyecto personal inspirado en la estética limpia, el buen calce y el cuidado por los detalles, hoy cobra vida en cada colección pensada especialmente para ti.',
  storyPhotoCaption: 'Hachiko — By Daniela Durán',
  storySignature: 'Daniela Durán — Fundadora',
  storyImageUrl: '',
  promoTitle: 'BIENVENIDA A HACHIKO 🖤',
  promoSubtitle:
    'Te damos un 10% de descuento para tener tu primera prenda Hachiko',
  promoButtonText: 'Enviar',
  promoDismissText: 'Continuar sin descuento',
  footerDescription: 'Moda femenina minimalista — By Daniela Durán.',
  whatsappNumber: '56976689003',
  contactEmail: 'contactohachiko@gmail.com',
  instagramHandle: '@tiendahachiko.cl',
  instagramUrl: 'https://www.instagram.com/tiendahachiko.cl/',
  instagramFeedUrl: '',
  instagramImages: [],
  instagramImageLinks: {},
  instagramPosts: [],
  shippingPolicyText: DEFAULT_SHIPPING_POLICY_TEXT,
  returnsPolicyText: DEFAULT_RETURNS_POLICY_TEXT,
  faqItems: DEFAULT_FAQ_ITEMS,
};

interface SiteTextsContextType {
  texts: SiteTexts;
  refreshTexts: (override?: SiteTexts) => void;
}

const SiteTextsContext = createContext<SiteTextsContextType>({
  texts: FALLBACK_TEXTS,
  refreshTexts: () => {},
});

export function SiteTextsProvider({ children }: { children: React.ReactNode }) {
  const [texts, setTexts] = useState<SiteTexts>(FALLBACK_TEXTS);

  const refreshTexts = useCallback((override?: SiteTexts) => {
    if (override) {
      setTexts({ ...FALLBACK_TEXTS, ...override });
      return;
    }
    fetch(`/api/site-texts?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.texts) {
          setTexts({ ...FALLBACK_TEXTS, ...data.texts });
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    refreshTexts();
    const onFocus = () => refreshTexts();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshTexts]);

  return (
    <SiteTextsContext.Provider value={{ texts, refreshTexts }}>
      {children}
    </SiteTextsContext.Provider>
  );
}

export function useSiteTexts() {
  return useContext(SiteTextsContext).texts;
}

export function useRefreshSiteTexts() {
  return useContext(SiteTextsContext).refreshTexts;
}
