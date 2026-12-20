import { NextRequest, NextResponse } from 'next/server';
import { getSiteTexts, saveSiteTexts, resetSiteTexts, DEFAULT_SITE_TEXTS } from '@/lib/site-texts';
import { isAdminRequest } from '@/lib/security/auth';
import { rateLimit } from '@/lib/security/rateLimit';
import { sanitizeString, sanitizeUrl } from '@/lib/security/sanitize';
import { parseInstagramPostUrl, sanitizeInstagramFeedUrl } from '@/lib/instagram';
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

    const cleanContactEmail =
      sanitizeString(raw.contactEmail, 120) || DEFAULT_SITE_TEXTS.contactEmail;

    const cleanInstagramHandle =
      sanitizeString(raw.instagramHandle, 60) || DEFAULT_SITE_TEXTS.instagramHandle;

    const cleanHeroImage = raw.heroImageUrl ? sanitizeUrl(raw.heroImageUrl, 600) : '';
    const cleanStoryImage = raw.storyImageUrl ? sanitizeUrl(raw.storyImageUrl, 600) : '';

    const cleanInstagramFeedUrl = sanitizeInstagramFeedUrl(raw.instagramFeedUrl);

    const cleanInstagramImages = Array.isArray(raw.instagramImages)
      ? raw.instagramImages.map((u) => sanitizeUrl(u, 600)).filter(Boolean).slice(0, 8)
      : [];

    const cleanInstagramImageLinks: Record<string, string> = {};
    if (raw.instagramImageLinks && typeof raw.instagramImageLinks === 'object') {
      for (const imgUrl of cleanInstagramImages) {
        const rawLink = (raw.instagramImageLinks as Record<string, unknown>)[imgUrl];
        if (typeof rawLink === 'string' && rawLink.trim()) {
          const parsedPost = parseInstagramPostUrl(rawLink);
          const safeLink = parsedPost?.canonicalUrl || sanitizeUrl(rawLink, 400);
          if (safeLink) cleanInstagramImageLinks[imgUrl] = safeLink;
        }
      }
    }

    const cleanInstagramPosts = Array.isArray(raw.instagramPosts)
      ? Array.from(
          new Set(
            raw.instagramPosts
              .map((u) => parseInstagramPostUrl(u)?.canonicalUrl || '')
              .filter(Boolean)
          )
        ).slice(0, 8)
      : [];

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
      heroImageUrl: cleanHeroImage,
      marqueeItems: cleanMarquee.length > 0 ? cleanMarquee : DEFAULT_SITE_TEXTS.marqueeItems,
      catalogTag: sanitizeString(raw.catalogTag, 60) || DEFAULT_SITE_TEXTS.catalogTag,
      catalogTitle: sanitizeString(raw.catalogTitle, 100) || DEFAULT_SITE_TEXTS.catalogTitle,
      catalogSubtitle:
        sanitizeString(raw.catalogSubtitle, 300) || DEFAULT_SITE_TEXTS.catalogSubtitle,
      storySubtitle:
        sanitizeString(raw.storySubtitle, 80) || DEFAULT_SITE_TEXTS.storySubtitle,
      storyTitleLine1:
        sanitizeString(raw.storyTitleLine1, 80) || DEFAULT_SITE_TEXTS.storyTitleLine1,
      storyTitleLine2:
        sanitizeString(raw.storyTitleLine2, 100) || DEFAULT_SITE_TEXTS.storyTitleLine2,
      storyParagraph:
        sanitizeString(raw.storyParagraph, 1200) || DEFAULT_SITE_TEXTS.storyParagraph,
      storyParagraph2:
        sanitizeString(raw.storyParagraph2, 1200) ?? DEFAULT_SITE_TEXTS.storyParagraph2,
      storyPhotoCaption:
        sanitizeString(raw.storyPhotoCaption, 200) || DEFAULT_SITE_TEXTS.storyPhotoCaption,
      storySignature:
        sanitizeString(raw.storySignature, 120) || DEFAULT_SITE_TEXTS.storySignature,
      storyImageUrl: cleanStoryImage,
      promoTitle: sanitizeString(raw.promoTitle, 120) || DEFAULT_SITE_TEXTS.promoTitle,
      promoSubtitle: sanitizeString(raw.promoSubtitle, 300) || DEFAULT_SITE_TEXTS.promoSubtitle,
      promoButtonText:
        sanitizeString(raw.promoButtonText, 50) || DEFAULT_SITE_TEXTS.promoButtonText,
      promoDismissText:
        sanitizeString(raw.promoDismissText, 80) || DEFAULT_SITE_TEXTS.promoDismissText,
      footerDescription:
        sanitizeString(raw.footerDescription, 250) || DEFAULT_SITE_TEXTS.footerDescription,
      whatsappNumber: cleanWhatsapp,
      contactEmail: cleanContactEmail,
      instagramHandle: cleanInstagramHandle,
      instagramUrl: cleanInstagram,
      instagramFeedUrl: cleanInstagramFeedUrl,
      instagramImages: cleanInstagramImages,
      instagramImageLinks: cleanInstagramImageLinks,
      instagramPosts: cleanInstagramPosts,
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
