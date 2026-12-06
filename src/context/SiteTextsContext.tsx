'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { SiteTexts } from '@/types';

const FALLBACK_TEXTS: SiteTexts = {
  announcements: [
    'ENVÍOS SOLO POR BLUE EXPRESS A TODO CHILE • GRATIS SOBRE $60.000',
    'PAGO SEGURO CON MERCADO PAGO • HASTA 6 CUOTAS SIN INTERÉS',
    'NUEVA COLECCIÓN HACHIKO • BY DANIELA DURÁN',
    'CAMBIOS Y DEVOLUCIONES HASTA 30 DÍAS',
  ],
  heroTag: 'Colección 2026 — By Daniela Durán',
  heroTitleLine1: 'Statement Wear,',
  heroTitleLine2: 'Hecho en Chile.',
  heroSubtitle:
    'Prendas de autor diseñadas para empoderar tu silueta con elegancia atemporal. Corsets estructurados, vestidos drapeados y calzado en 100% cuero legítimo.',
  heroPrimaryCta: 'Ver Colección',
  heroSecondaryCta: 'Tops & Corsets',
  marqueeItems: [
    'ENVÍOS SOLO POR BLUE EXPRESS A TODO CHILE',
    'ENVÍO GRATIS EN COMPRAS SOBRE $60.000',
    '100% CUERO CHILENO & CONFECCIÓN LOCAL',
    'PAGO SEGURO CON MERCADO PAGO EN HASTA 6 CUOTAS',
    'POLÍTICAS DE CAMBIOS & DEVOLUCIONES HASTA 30 DÍAS',
  ],
  catalogTag: 'Diseño Exclusivo',
  catalogTitle: 'Prendas de Temporada',
  catalogSubtitle:
    'Siluetas que favorecen y abrazan tu figura con elegancia y calce perfecto.',
  storyTitleLine1: '¿Qué es Hachiko?',
  storyTitleLine2: 'Moda de autor hecha para ti.',
  storyParagraph:
    'Nacimos para desafiar la producción masiva creando piezas únicas que celebran tu figura y te hacen sentir segura y radiante. Cada corset estructurado, vestido drapeado y calzado en cuero legítimo es ideado y confeccionado en Chile con la más alta dedicación.',
  storyPhotoCaption:
    'Prendas creadas a mano por artesanas chilenas con amor y dedicación.',
  storySignature: 'Daniela Durán — Directora Creativa & Fundadora',
  promoTitle: 'Un regalo especial para tu primera compra',
  promoSubtitle:
    'Queremos que vivas la experiencia Hachiko con un 10% OFF en toda la tienda usando el cupón HACHIKO10.',
  promoButtonText: 'LO QUIERO',
  promoDismissText: 'No bb, me lo pierdo.',
  footerDescription:
    'Moda de autor chilena. Diseñado y confeccionado éticamente en Chile.',
  whatsappNumber: '56987654321',
  instagramUrl: 'https://instagram.com',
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
    fetch('/api/site-texts')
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
