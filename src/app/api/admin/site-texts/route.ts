import { NextRequest, NextResponse } from 'next/server';
import { getSiteTexts, saveSiteTexts, resetSiteTexts, DEFAULT_SITE_TEXTS } from '@/lib/site-texts';
import { isAdminRequest } from '@/lib/security/auth';
import { rateLimit } from '@/lib/security/rateLimit';
import { sanitizeString, sanitizeUrl } from '@/lib/security/sanitize';
import { parseInstagramPostUrl, sanitizeInstagramFeedUrl } from '@/lib/instagram';
import { sanitizeCustomColors } from '@/data/colors';
import { SiteTexts } from '@/types';

export const dynamic = 'force-dynamic';

/** Preserves multiline formatting cleanly while stripping HTML/control chars. */
function sanitizeMultilineText(input: unknown, maxLength = 8000): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\r\n/g, '\n')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLength);
}

/** Respects intentionally edited/cleared strings instead of snapping back to defaults. */
function pickEditableText(rawValue: unknown, fallback: string, maxLength: number): string {
  if (rawValue === undefined) return fallback;
  return sanitizeString(rawValue, maxLength);
}

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const texts = await getSiteTexts();
  return NextResponse.json(
    { texts },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' } }
  );
}

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const limiter = rateLimit(req, 40, 60000);
  if (!limiter.success) {
    return NextResponse.json({ error: 'Demasiadas solicitudes.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const raw = (body?.texts || {}) as Partial<SiteTexts>;
    const existing = await getSiteTexts();

    const cleanAnnouncements = Array.isArray(raw.announcements)
      ? raw.announcements.map((a) => sanitizeString(a, 160)).filter(Boolean).slice(0, 10)
      : existing.announcements;

    const cleanMarquee = Array.isArray(raw.marqueeItems)
      ? raw.marqueeItems.map((m) => sanitizeString(m, 160)).filter(Boolean).slice(0, 12)
      : existing.marqueeItems;

    const cleanWhatsapp =
      raw.whatsappNumber !== undefined
        ? sanitizeString(raw.whatsappNumber, 20).replace(/[^0-9]/g, '') ||
          DEFAULT_SITE_TEXTS.whatsappNumber
        : existing.whatsappNumber;

    const cleanInstagram =
      raw.instagramUrl !== undefined
        ? sanitizeUrl(raw.instagramUrl, 300) || DEFAULT_SITE_TEXTS.instagramUrl
        : existing.instagramUrl;

    const cleanHeroImage =
      raw.heroImageUrl !== undefined
        ? raw.heroImageUrl
          ? sanitizeUrl(raw.heroImageUrl, 600)
          : ''
        : existing.heroImageUrl;

    const cleanHeroMobileImage =
      raw.heroMobileImageUrl !== undefined
        ? raw.heroMobileImageUrl
          ? sanitizeUrl(raw.heroMobileImageUrl, 600)
          : ''
        : existing.heroMobileImageUrl || '';

    const cleanStoryImage =
      raw.storyImageUrl !== undefined
        ? raw.storyImageUrl
          ? sanitizeUrl(raw.storyImageUrl, 600)
          : ''
        : existing.storyImageUrl;

    const cleanInstagramFeedUrl =
      raw.instagramFeedUrl !== undefined
        ? sanitizeInstagramFeedUrl(raw.instagramFeedUrl)
        : existing.instagramFeedUrl || '';

    const cleanInstagramImages = Array.isArray(raw.instagramImages)
      ? raw.instagramImages.map((u) => sanitizeUrl(u, 600)).filter(Boolean).slice(0, 8)
      : existing.instagramImages || [];

    const cleanInstagramImageLinks: Record<string, string> = {};
    const sourceLinks =
      raw.instagramImageLinks !== undefined
        ? raw.instagramImageLinks
        : existing.instagramImageLinks;
    if (sourceLinks && typeof sourceLinks === 'object') {
      for (const imgUrl of cleanInstagramImages) {
        const rawLink = (sourceLinks as Record<string, unknown>)[imgUrl];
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
      : existing.instagramPosts || [];

    const cleanInstagramPostVideos: Record<string, string> = {};
    const sourcePostVideos =
      raw.instagramPostVideos !== undefined
        ? raw.instagramPostVideos
        : existing.instagramPostVideos;
    if (sourcePostVideos && typeof sourcePostVideos === 'object') {
      for (const postUrl of cleanInstagramPosts) {
        const rawVid = (sourcePostVideos as Record<string, unknown>)[postUrl];
        if (typeof rawVid === 'string' && rawVid.trim()) {
          const safeVid = sanitizeUrl(rawVid, 1000);
          if (safeVid) cleanInstagramPostVideos[postUrl] = safeVid;
        }
      }
    }

    const cleanCustomColors =
      raw.customColors !== undefined
        ? sanitizeCustomColors(raw.customColors)
        : existing.customColors || [];

    const cleanShippingPolicy =
      raw.shippingPolicyText !== undefined
        ? sanitizeMultilineText(raw.shippingPolicyText, 12000)
        : existing.shippingPolicyText || DEFAULT_SITE_TEXTS.shippingPolicyText;

    const cleanReturnsPolicy =
      raw.returnsPolicyText !== undefined
        ? sanitizeMultilineText(raw.returnsPolicyText, 12000)
        : existing.returnsPolicyText || DEFAULT_SITE_TEXTS.returnsPolicyText;

    const cleanFaqItems = Array.isArray(raw.faqItems)
      ? raw.faqItems
          .map((item) => ({
            q: sanitizeString(item?.q, 220),
            a: sanitizeMultilineText(item?.a, 1500),
          }))
          .filter((item) => item.q && item.a)
          .slice(0, 20)
      : existing.faqItems || DEFAULT_SITE_TEXTS.faqItems;

    const sanitized: SiteTexts = {
      announcements: cleanAnnouncements,
      heroTag: pickEditableText(raw.heroTag, existing.heroTag, 120),
      heroTitleLine1: pickEditableText(raw.heroTitleLine1, existing.heroTitleLine1, 100),
      heroTitleLine2: pickEditableText(raw.heroTitleLine2, existing.heroTitleLine2, 100),
      heroSubtitle: pickEditableText(raw.heroSubtitle, existing.heroSubtitle, 500),
      heroPrimaryCta: pickEditableText(raw.heroPrimaryCta, existing.heroPrimaryCta, 60),
      heroSecondaryCta: pickEditableText(raw.heroSecondaryCta, existing.heroSecondaryCta, 60),
      heroImageUrl: cleanHeroImage,
      heroMobileImageUrl: cleanHeroMobileImage,
      marqueeItems: cleanMarquee,
      catalogTag: pickEditableText(raw.catalogTag, existing.catalogTag, 80),
      catalogTitle: pickEditableText(raw.catalogTitle, existing.catalogTitle, 120),
      catalogSubtitle: pickEditableText(raw.catalogSubtitle, existing.catalogSubtitle, 400),
      storySubtitle: pickEditableText(raw.storySubtitle, existing.storySubtitle, 100),
      storyTitleLine1: pickEditableText(raw.storyTitleLine1, existing.storyTitleLine1, 100),
      storyTitleLine2: pickEditableText(raw.storyTitleLine2, existing.storyTitleLine2, 120),
      storyParagraph:
        raw.storyParagraph !== undefined
          ? sanitizeMultilineText(raw.storyParagraph, 2000)
          : existing.storyParagraph,
      storyParagraph2:
        raw.storyParagraph2 !== undefined
          ? sanitizeMultilineText(raw.storyParagraph2, 2000)
          : existing.storyParagraph2,
      storyPhotoCaption: pickEditableText(raw.storyPhotoCaption, existing.storyPhotoCaption, 220),
      storySignature: pickEditableText(raw.storySignature, existing.storySignature, 140),
      storyImageUrl: cleanStoryImage,
      promoTitle: pickEditableText(raw.promoTitle, existing.promoTitle, 140),
      promoSubtitle: pickEditableText(raw.promoSubtitle, existing.promoSubtitle, 400),
      promoButtonText: pickEditableText(raw.promoButtonText, existing.promoButtonText, 60),
      promoDismissText: pickEditableText(raw.promoDismissText, existing.promoDismissText, 100),
      footerDescription: pickEditableText(raw.footerDescription, existing.footerDescription, 300),
      whatsappNumber: cleanWhatsapp,
      contactEmail: pickEditableText(raw.contactEmail, existing.contactEmail, 140),
      instagramHandle: pickEditableText(raw.instagramHandle, existing.instagramHandle, 80),
      instagramUrl: cleanInstagram,
      instagramFeedUrl: cleanInstagramFeedUrl,
      instagramImages: cleanInstagramImages,
      instagramImageLinks: cleanInstagramImageLinks,
      instagramPosts: cleanInstagramPosts,
      instagramPostVideos: cleanInstagramPostVideos,
      customColors: cleanCustomColors,
      shippingPolicyText: cleanShippingPolicy,
      returnsPolicyText: cleanReturnsPolicy,
      faqItems: cleanFaqItems,
    };

    const saved = await saveSiteTexts(sanitized);
    return NextResponse.json(
      { success: true, texts: saved },
      { headers: { 'Cache-Control': 'no-store' } }
    );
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
