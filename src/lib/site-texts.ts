import fs from 'fs';
import path from 'path';
import { SiteTexts } from '@/types';
import { getSupabaseAdmin } from './supabase';

export const DEFAULT_SITE_TEXTS: SiteTexts = {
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

const SITE_TEXTS_FILE = path.join(process.cwd(), 'data', 'site-texts.json');

function ensureLocalTextsFile() {
  const dir = path.dirname(SITE_TEXTS_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(SITE_TEXTS_FILE)) {
    fs.writeFileSync(SITE_TEXTS_FILE, JSON.stringify(DEFAULT_SITE_TEXTS, null, 2), 'utf-8');
  }
}

export async function getSiteTexts(): Promise<SiteTexts> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    try {
      ensureLocalTextsFile();
      const raw = JSON.parse(fs.readFileSync(SITE_TEXTS_FILE, 'utf-8'));
      return { ...DEFAULT_SITE_TEXTS, ...raw };
    } catch {
      return DEFAULT_SITE_TEXTS;
    }
  }

  const { data, error } = await supabase
    .from('site_texts')
    .select('data')
    .eq('id', 'main')
    .single();

  if (error || !data?.data) {
    return DEFAULT_SITE_TEXTS;
  }

  return { ...DEFAULT_SITE_TEXTS, ...data.data };
}

export async function saveSiteTexts(texts: SiteTexts): Promise<SiteTexts> {
  const merged: SiteTexts = { ...DEFAULT_SITE_TEXTS, ...texts };
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    ensureLocalTextsFile();
    fs.writeFileSync(SITE_TEXTS_FILE, JSON.stringify(merged, null, 2), 'utf-8');
    return merged;
  }

  const { data, error } = await supabase
    .from('site_texts')
    .upsert({ id: 'main', data: merged }, { onConflict: 'id' })
    .select('data')
    .single();

  if (error) {
    console.error('Supabase error saving site texts:', error.message);
    throw new Error(error.message);
  }

  return { ...DEFAULT_SITE_TEXTS, ...(data?.data || merged) };
}

export async function resetSiteTexts(): Promise<SiteTexts> {
  return saveSiteTexts(DEFAULT_SITE_TEXTS);
}
