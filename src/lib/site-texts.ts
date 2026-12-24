import fs from 'fs';
import path from 'path';
import { SiteTexts } from '@/types';
import { getSupabaseAdmin } from './supabase';
import {
  DEFAULT_FAQ_ITEMS,
  DEFAULT_RETURNS_POLICY_TEXT,
  DEFAULT_SHIPPING_POLICY_TEXT,
} from './default-policies';

export const DEFAULT_SITE_TEXTS: SiteTexts = {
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
  heroMobileImageUrl: '',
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
  instagramPostVideos: {},
  customColors: [],
  shippingPolicyText: DEFAULT_SHIPPING_POLICY_TEXT,
  returnsPolicyText: DEFAULT_RETURNS_POLICY_TEXT,
  faqItems: DEFAULT_FAQ_ITEMS,
};

const SITE_TEXTS_KEY = 'main_v2';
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
    .eq('id', SITE_TEXTS_KEY)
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
    .upsert({ id: SITE_TEXTS_KEY, data: merged }, { onConflict: 'id' })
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
