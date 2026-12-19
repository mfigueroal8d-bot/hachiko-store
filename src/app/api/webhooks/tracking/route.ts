import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  getOrderById,
  getOrderByTrackingNumber,
  ORDER_STATUS_RANK,
  updateOrderDetails,
  VALID_ORDER_STATUSES,
} from '@/lib/orders';
import { mapCarrierTextToStatus } from '@/lib/tracking-sync';
import { sendOrderStatusUpdateEmail } from '@/lib/mailer';
import { rateLimit } from '@/lib/security/rateLimit';
import { sanitizeString } from '@/lib/security/sanitize';
import { CarrierCheckpoint, OrderStatus } from '@/types';

export const dynamic = 'force-dynamic';

function timingSafeCompare(a: string, b: string): boolean {
  const ah = crypto.createHash('sha256').update(a).digest();
  const bh = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ah, bh);
}

function verifyWebhookAuth(req: NextRequest, rawBody: string): boolean {
  const secret = process.env.TRACKING_WEBHOOK_SECRET || '';
  if (!secret) {
    // Fail closed if TRACKING_WEBHOOK_SECRET is not configured in production
    return process.env.NODE_ENV !== 'production';
  }

  const authHeader = req.headers.get('authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (timingSafeCompare(token, secret)) return true;
  }

  const headerSecret =
    req.headers.get('x-webhook-secret') ||
    req.headers.get('x-tracking-secret') ||
    new URL(req.url).searchParams.get('secret') ||
    '';
  if (headerSecret && timingSafeCompare(headerSecret.trim(), secret)) return true;

  // Support HMAC-SHA256 signatures (e.g. TrackingMore / AfterShip style)
  const sigHeader =
    req.headers.get('aftership-hmac-sha256') ||
    req.headers.get('x-signature') ||
    '';
  if (sigHeader) {
    const expectedHex = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    const expectedB64 = crypto.createHmac('sha256', secret).update(rawBody).digest('base64');
    if (timingSafeCompare(sigHeader.trim(), expectedHex) || timingSafeCompare(sigHeader.trim(), expectedB64)) {
      return true;
    }
  }

  return false;
}

/**
 * Automatic Carrier Tracking Webhook
 * Accepts real-time push updates from TrackingMore, 17TRACK, AfterShip, Blue Express B2B, or Zapier/n8n.
 * Updates order status + carrier checkpoints and emails the customer automatically.
 */
export async function POST(req: NextRequest) {
  const limiter = rateLimit(req, 60, 60000);
  if (!limiter.success) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  try {
    const rawBody = await req.text();
    if (!verifyWebhookAuth(req, rawBody)) {
      return NextResponse.json({ error: 'Unauthorized webhook' }, { status: 401 });
    }

    const body = rawBody ? JSON.parse(rawBody) : {};

    // Normalize across TrackingMore, 17TRACK, AfterShip, and custom Blue Express payloads
    const dataNode = body?.data?.tracking || body?.data || body?.msg || body;
    const trackingNumber = sanitizeString(
      dataNode?.tracking_number ||
        dataNode?.number ||
        body?.trackingNumber ||
        body?.tracking_number ||
        '',
      80
    );
    const orderNumber = sanitizeString(
      dataNode?.order_number ||
        dataNode?.order_id ||
        dataNode?.tag ||
        body?.orderNumber ||
        '',
      40
    );

    const order =
      (trackingNumber ? await getOrderByTrackingNumber(trackingNumber) : null) ||
      (orderNumber ? await getOrderById(orderNumber) : null);

    if (!order) {
      return NextResponse.json({ received: true, matched: false }, { status: 200 });
    }

    const rawTag = String(
      dataNode?.delivery_status ||
        dataNode?.substatus ||
        dataNode?.tag ||
        dataNode?.track_info?.latest_status?.status ||
        body?.status ||
        ''
    );

    const rawMessage = sanitizeString(
      dataNode?.latest_event ||
        dataNode?.track_info?.latest_event?.description ||
        body?.message ||
        body?.note ||
        '',
      220
    );

    const rawLocation = sanitizeString(
      dataNode?.latest_location ||
        dataNode?.track_info?.latest_event?.location ||
        body?.location ||
        '',
      120
    );

    const explicitStatus = VALID_ORDER_STATUSES.includes(body?.status as OrderStatus)
      ? (body.status as OrderStatus)
      : null;
    const mappedStatus = explicitStatus || mapCarrierTextToStatus(rawTag, rawMessage);

    const existingEvents: CarrierCheckpoint[] = Array.isArray(order.carrierEvents)
      ? order.carrierEvents
      : [];
    const newEvents: CarrierCheckpoint[] = rawMessage
      ? [
          {
            at: new Date().toISOString(),
            message: rawMessage,
            location: rawLocation || undefined,
            tag: rawTag || undefined,
          },
          ...existingEvents.filter((e) => e.message !== rawMessage),
        ].slice(0, 30)
      : existingEvents;

    const currentRank = ORDER_STATUS_RANK[order.status] ?? 0;
    const nextRank = mappedStatus ? ORDER_STATUS_RANK[mappedStatus] ?? 0 : -1;
    const shouldAdvance =
      Boolean(mappedStatus) &&
      mappedStatus !== order.status &&
      (nextRank > currentRank ||
        (nextRank === currentRank &&
          (mappedStatus === 'ready_for_pickup' || mappedStatus === 'out_for_delivery')));

    const updated = await updateOrderDetails(order.id, {
      status: shouldAdvance && mappedStatus ? mappedStatus : order.status,
      note: rawMessage || undefined,
      source: 'carrier',
      carrierEvents: newEvents,
      lastTrackingSyncAt: new Date().toISOString(),
    });

    let emailSent = false;
    if (shouldAdvance && updated) {
      const mailRes = await sendOrderStatusUpdateEmail(updated).catch(() => null);
      emailSent = Boolean(mailRes?.ok);
      if (emailSent) {
        await updateOrderDetails(updated.id, {
          notifiedStatus: updated.status,
          source: 'carrier',
        }).catch(() => null);
      }
    }

    return NextResponse.json({
      received: true,
      matched: true,
      orderNumber: order.orderNumber,
      status: updated?.status || order.status,
      statusUpdated: shouldAdvance,
      emailSent,
    });
  } catch (err) {
    console.error('Error processing tracking webhook:', err);
    return NextResponse.json({ error: 'Invalid tracking webhook payload' }, { status: 400 });
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'Tracking webhook active',
    secretConfigured: Boolean(process.env.TRACKING_WEBHOOK_SECRET),
  });
}
