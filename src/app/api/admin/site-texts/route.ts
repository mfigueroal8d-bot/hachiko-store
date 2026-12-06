import { NextRequest, NextResponse } from 'next/server';
import { getSiteTexts, saveSiteTexts, resetSiteTexts, DEFAULT_SITE_TEXTS } from '@/lib/site-texts';
import { isAdminRequest } from '@/lib/security/auth';
import { rateLimit } from '@/lib/security/rateLimit';
import { sanitizeString, sanitizeUrl } from '@/lib/security/sanitize';
import { SiteTexts } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const texts = await getSiteTexts();
  return NextResponse.json({ texts });
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const limiter = rateLimit(req, 30, 60000);
  if (!limiter.success) {
    return NextResponse.json({ error: 'Demasiadas solicitudes.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const raw = (body?.texts || {}) as Partial<SiteTexts>;

    const cleanAnnouncements = Array.isArray(raw.announcements)
      ? raw.announcements.map((a) => sanitizeString(a, 140)).filter(Boolean).slice(0, 10)
      : DEFAULT_SITE_TEXTS.announcements;

    const cleanMarquee = Array.isArray(raw.marqueeItems)
      ? raw.marqueeItems.map((m) => sanitizeString(m, 140)).filter(Boolean).slice(0, 12)
      : DEFAULT_SITE_TEXTS.marqueeItems;

    const cleanWhatsapp =
      sanitizeString(raw.whatsappNumber, 20).replace(/[^0-9]/g, '') ||
      DEFAULT_SITE_TEXTS.whatsappNumber;

    const cleanInstagram =
      sanitizeUrl(raw.instagramUrl, 300) || DEFAULT_SITE_TEXTS.instagramUrl;

    const sanitized: SiteTexts = {
      announcements:
        cleanAnnouncements.length > 0 ? cleanAnnouncements : DEFAULT_SITE_TEXTS.announcements,
      heroTag: sanitizeString(raw.heroTag, 100) || DEFAULT_SITE_TEXTS.heroTag,
      heroTitleLine1: sanitizeString(raw.heroTitleLine1, 80) || DEFAULT_SITE_TEXTS.heroTitleLine1,
      heroTitleLine2: sanitizeString(raw.heroTitleLine2, 80) || DEFAULT_SITE_TEXTS.heroTitleLine2,
      heroSubtitle: sanitizeString(raw.heroSubtitle, 400) || DEFAULT_SITE_TEXTS.heroSubtitle,
      heroPrimaryCta: sanitizeString(raw.heroPrimaryCta, 50) || DEFAULT_SITE_TEXTS.heroPrimaryCta,
      heroSecondaryCta:
        sanitizeString(raw.heroSecondaryCta, 50) || DEFAULT_SITE_TEXTS.heroSecondaryCta,
      marqueeItems: cleanMarquee.length > 0 ? cleanMarquee : DEFAULT_SITE_TEXTS.marqueeItems,
      catalogTag: sanitizeString(raw.catalogTag, 60) || DEFAULT_SITE_TEXTS.catalogTag,
      catalogTitle: sanitizeString(raw.catalogTitle, 100) || DEFAULT_SITE_TEXTS.catalogTitle,
      catalogSubtitle:
        sanitizeString(raw.catalogSubtitle, 300) || DEFAULT_SITE_TEXTS.catalogSubtitle,
      storyTitleLine1:
        sanitizeString(raw.storyTitleLine1, 80) || DEFAULT_SITE_TEXTS.storyTitleLine1,
      storyTitleLine2:
        sanitizeString(raw.storyTitleLine2, 100) || DEFAULT_SITE_TEXTS.storyTitleLine2,
      storyParagraph:
        sanitizeString(raw.storyParagraph, 1000) || DEFAULT_SITE_TEXTS.storyParagraph,
      storyPhotoCaption:
        sanitizeString(raw.storyPhotoCaption, 200) || DEFAULT_SITE_TEXTS.storyPhotoCaption,
      storySignature:
        sanitizeString(raw.storySignature, 120) || DEFAULT_SITE_TEXTS.storySignature,
      promoTitle: sanitizeString(raw.promoTitle, 120) || DEFAULT_SITE_TEXTS.promoTitle,
      promoSubtitle: sanitizeString(raw.promoSubtitle, 300) || DEFAULT_SITE_TEXTS.promoSubtitle,
      promoButtonText:
        sanitizeString(raw.promoButtonText, 50) || DEFAULT_SITE_TEXTS.promoButtonText,
      promoDismissText:
        sanitizeString(raw.promoDismissText, 80) || DEFAULT_SITE_TEXTS.promoDismissText,
      footerDescription:
        sanitizeString(raw.footerDescription, 250) || DEFAULT_SITE_TEXTS.footerDescription,
      whatsappNumber: cleanWhatsapp,
      instagramUrl: cleanInstagram,
    };

    const saved = await saveSiteTexts(sanitized);
    return NextResponse.json({ success: true, texts: saved });
  } catch (err: any) {
    console.error('Error saving site texts:', err);
    return NextResponse.json(
      { error: err.message || 'Error al guardar los textos del sitio' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const texts = await resetSiteTexts();
    return NextResponse.json({ success: true, texts });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Error al restablecer textos' },
      { status: 500 }
    );
  }
}
