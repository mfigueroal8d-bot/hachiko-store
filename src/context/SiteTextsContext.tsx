'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { SiteTexts } from '@/types';

const FALLBACK_TEXTS: SiteTexts = {
  announcements: [
    '10% DE DESCUENTO EN TU PRIMERA COMPRA',
    'ENVÍOS A TODO CHILE POR BLUE EXPRESS',
    'PAGO SEGURO CON MERCADO PAGO',
    'CAMBIOS Y DEVOLUCIONES',
  ],
  heroTag: 'HACHIKO — BY DANIELA DURÁN',
  heroTitleLine1: 'Esenciales que',
  heroTitleLine2: 'hablan por ti.',
  heroSubtitle:
    'Moda femenina de estética minimalista y atemporal. Vestidos, tops, bikinis y piezas seleccionadas con atención en cada detalle.',
  heroPrimaryCta: 'Nuevos ingresos',
  heroSecondaryCta: 'Ver tienda',
  heroImageUrl: '',
  marqueeItems: [
    'ENVÍOS A TODO CHILE POR BLUE EXPRESS',
    '10% DE DESCUENTO EN TU PRIMERA COMPRA',
    'PAGO SEGURO CON MERCADO PAGO',
    'CAMBIOS Y DEVOLUCIONES',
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
  footerDescription:
    'Moda femenina minimalista — By Daniela Durán.',
  whatsappNumber: '56976689003',
  contactEmail: 'contactohachiko@gmail.com',
  instagramHandle: '@tiendahachiko.cl',
  instagramUrl: 'https://www.instagram.com/tiendahachiko.cl/',
  instagramFeedUrl: '',
  instagramImages: [],
  instagramImageLinks: {},
  instagramPosts: [],
};

interface SiteTextsContextType {
  texts: SiteTexts;
  refreshTexts: () => void;
}

const SiteTextsContext = createContext<SiteTextsContextType>({
  texts: FALLBACK_TEXTS,
  refreshTexts: () => {},
});

export function SiteTextsProvider({ children }: { children: React.ReactNode }) {
  const [texts, setTexts] = useState<SiteTexts>(FALLBACK_TEXTS);

  const refreshTexts = useCallback(() => {
    fetch('/api/site-texts', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data?.texts) {
          setTexts({ ...FALLBACK_TEXTS, ...data.texts });
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    refreshTexts();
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
