import { CarrierCheckpoint, Order, OrderStatus } from '@/types';
import { ORDER_STATUS_RANK, updateOrderDetails } from './orders';
import { sendOrderStatusUpdateEmail } from './mailer';

export type TrackingProvider = 'trackingmore' | '17track' | 'aftership' | 'none';

export interface TrackingProviderStatus {
  configured: boolean;
  provider: TrackingProvider;
  webhookProtected: boolean;
}

export function getTrackingProviderStatus(): TrackingProviderStatus {
  const webhookProtected = Boolean(process.env.TRACKING_WEBHOOK_SECRET);
  if (process.env.TRACKINGMORE_API_KEY) {
    return { configured: true, provider: 'trackingmore', webhookProtected };
  }
  if (process.env.TRACK17_API_KEY) {
    return { configured: true, provider: '17track', webhookProtected };
  }
  if (process.env.AFTERSHIP_API_KEY) {
    return { configured: true, provider: 'aftership', webhookProtected };
  }
  return { configured: false, provider: 'none', webhookProtected };
}

function resolveCourierCode(carrier: string | undefined, provider: TrackingProvider): string {
  const c = (carrier || 'Blue Express').toLowerCase();
  if (provider === 'trackingmore' || provider === 'aftership') {
    if (c.includes('starken')) return 'starken';
    if (c.includes('chilexpress')) return 'chilexpress';
    return 'blue-express';
  }
  // 17TRACK carrier codes (Blue Express Chile: 190261, Chilexpress: 190020)
  if (c.includes('chilexpress')) return '190020';
  return '190261';
}

/**
 * Maps raw courier tags and Spanish checkpoint descriptions (Blue Express / Starken / Chilexpress)
 * into Hachiko's standardized OrderStatus.
 */
export function mapCarrierTextToStatus(
  rawTag?: string,
  latestMessage?: string
): OrderStatus | null {
  const tag = (rawTag || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const msg = (latestMessage || '').toLowerCase();

  // Delivered
  if (
    tag === 'delivered' ||
    tag === '40' ||
    /\b(entregado|entrega exitosa|entregado a destinatario|entregado en domicilio|retirado por cliente)\b/.test(msg)
  ) {
    return 'delivered';
  }

  // Ready for pickup (Punto Blue / Sucursal)
  if (
    tag === 'pickup' ||
    tag === 'availableforpickup' ||
    tag === 'readyforpickup' ||
    tag === '35' ||
    /(listo para retiro|disponible para retiro|punto blue|retiro en sucursal|esperando retiro|en agencia para retiro)/.test(msg)
  ) {
    return 'ready_for_pickup';
  }

  // Out for delivery
  if (
    tag === 'outfordelivery' ||
    tag === 'delivery' ||
    tag === '30' ||
    /(en reparto|en ruta de entrega|sali[oó] a reparto|en camino a tu direcci[oó]n|en distribuci[oó]n)/.test(msg)
  ) {
    return 'out_for_delivery';
  }

  // In transit / shipped
  if (
    tag === 'transit' ||
    tag === 'intransit' ||
    tag === '10' ||
    tag === '20' ||
    /(en tr[aá]nsito|despachado|recibido en|en centro de distribuci[oó]n|admitido|enviado|en viaje|planta|hub)/.test(msg)
  ) {
    return 'shipped';
  }

  // Info received / label created -> ready to ship
  if (
    tag === 'inforeceived' ||
    tag === 'pending' ||
    tag === 'notfound' ||
    tag === '0' ||
    /(etiqueta creada|orden de servicio creada|listo para env[ií]o|informaci[oó]n recibida)/.test(msg)
  ) {
    return 'ready_to_ship';
  }

  return null;
}

/** Register a tracking number with the configured carrier aggregator (best-effort). */
export async function registerCarrierTracking(order: Order): Promise<void> {
  const trackingNumber = order.trackingNumber?.trim();
  if (!trackingNumber) return;

  const status = getTrackingProviderStatus();
  if (!status.configured) return;

  const courierCode = resolveCourierCode(order.trackingCarrier, status.provider);

  try {
    if (status.provider === 'trackingmore') {
      await fetch('https://api.trackingmore.com/v4/trackings/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Tracking-Api-Key': process.env.TRACKINGMORE_API_KEY || '',
        },
        body: JSON.stringify({
          tracking_number: trackingNumber,
          courier_code: courierCode,
          order_number: order.orderNumber,
          customer_email: order.customer.email,
          language: 'es',
        }),
      });
    } else if (status.provider === '17track') {
      await fetch('https://api.17track.net/track/v2.2/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          '17token': process.env.TRACK17_API_KEY || '',
        },
        body: JSON.stringify([
          {
            number: trackingNumber,
            carrier: Number(courierCode) || undefined,
            tag: order.orderNumber,
          },
        ]),
      });
    } else if (status.provider === 'aftership') {
      await fetch('https://api.aftership.com/tracking/2024-07/trackings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'as-api-key': process.env.AFTERSHIP_API_KEY || '',
        },
        body: JSON.stringify({
          tracking: {
            tracking_number: trackingNumber,
            slug: courierCode,
            order_id: order.orderNumber,
          },
        }),
      });
    }
  } catch (err) {
    console.warn('Carrier tracking registration notice:', err);
  }
}

async function fetchCarrierSnapshot(
  trackingNumber: string,
  carrier?: string
): Promise<{ status: OrderStatus | null; checkpoints: CarrierCheckpoint[] } | null> {
  const providerStatus = getTrackingProviderStatus();
  if (!providerStatus.configured) return null;

  const courierCode = resolveCourierCode(carrier, providerStatus.provider);

  try {
    if (providerStatus.provider === 'trackingmore') {
      const url = `https://api.trackingmore.com/v4/trackings/get?tracking_numbers=${encodeURIComponent(
        trackingNumber
      )}&courier_code=${encodeURIComponent(courierCode)}`;
      const res = await fetch(url, {
        headers: { 'Tracking-Api-Key': process.env.TRACKINGMORE_API_KEY || '' },
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = await res.json();
      const item = Array.isArray(json?.data) ? json.data[0] : json?.data;
      if (!item) return null;

      const rawEvents = [
        ...(item.origin_info?.trackinfo || []),
        ...(item.destination_info?.trackinfo || []),
      ];
      const checkpoints: CarrierCheckpoint[] = rawEvents
        .map((ev: any) => ({
          at: ev.checkpoint_date || ev.Date || new Date().toISOString(),
          message: ev.tracking_detail || ev.StatusDescription || ev.checkpoint_delivery_status || '',
          location: ev.location || ev.Details || undefined,
          tag: ev.checkpoint_delivery_status || ev.substatus || undefined,
        }))
        .filter((c: CarrierCheckpoint) => Boolean(c.message));

      const mapped = mapCarrierTextToStatus(
        item.delivery_status || item.substatus,
        checkpoints[0]?.message || item.latest_event
      );
      return { status: mapped, checkpoints };
    }

    if (providerStatus.provider === '17track') {
      const res = await fetch('https://api.17track.net/track/v2.2/gettrackinfo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          '17token': process.env.TRACK17_API_KEY || '',
        },
        body: JSON.stringify([{ number: trackingNumber }]),
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = await res.json();
      const item = json?.data?.accepted?.[0];
      const trackInfo = item?.track_info;
      if (!trackInfo) return null;

      const rawEvents = trackInfo.tracking?.providers?.[0]?.events || [];
      const checkpoints: CarrierCheckpoint[] = rawEvents
        .map((ev: any) => ({
          at: ev.time_iso || ev.time_utc || new Date().toISOString(),
          message: ev.description || '',
          location: ev.location || undefined,
          tag: ev.stage || undefined,
        }))
        .filter((c: CarrierCheckpoint) => Boolean(c.message));

      const mapped = mapCarrierTextToStatus(
        trackInfo.latest_status?.status || trackInfo.latest_status?.sub_status,
        checkpoints[0]?.message || trackInfo.latest_event?.description
      );
      return { status: mapped, checkpoints };
    }

    if (providerStatus.provider === 'aftership') {
      const url = `https://api.aftership.com/tracking/2024-07/trackings/${encodeURIComponent(
        courierCode
      )}/${encodeURIComponent(trackingNumber)}`;
      const res = await fetch(url, {
        headers: { 'as-api-key': process.env.AFTERSHIP_API_KEY || '' },
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = await res.json();
      const item = json?.data?.tracking;
      if (!item) return null;

      const checkpoints: CarrierCheckpoint[] = (item.checkpoints || [])
        .map((cp: any) => ({
          at: cp.checkpoint_time || new Date().toISOString(),
          message: cp.message || cp.subtag_message || '',
          location: [cp.city, cp.state, cp.country_name].filter(Boolean).join(', ') || undefined,
          tag: cp.tag || undefined,
        }))
        .filter((c: CarrierCheckpoint) => Boolean(c.message))
        .reverse();

      const mapped = mapCarrierTextToStatus(item.tag, checkpoints[0]?.message);
      return { status: mapped, checkpoints };
    }
  } catch (err) {
    console.warn('Carrier tracking fetch notice:', err);
  }

  return null;
}

/**
 * Syncs an order with the configured carrier tracking provider (if any), advances its status
 * monotonically, persists courier checkpoints, and emails the customer automatically on stage change.
 */
export async function syncOrderCarrierTracking(
  order: Order,
  opts: { force?: boolean; minIntervalMs?: number } = {}
): Promise<{ order: Order; updated: boolean; emailSent: boolean }> {
  if (!order.trackingNumber || order.status === 'delivered' || order.status === 'rejected') {
    return { order, updated: false, emailSent: false };
  }

  const providerStatus = getTrackingProviderStatus();
  if (!providerStatus.configured) {
    return { order, updated: false, emailSent: false };
  }

  const minIntervalMs = opts.minIntervalMs ?? 5 * 60 * 1000; // 5 min throttle by default
  if (!opts.force && order.lastTrackingSyncAt) {
    const elapsed = Date.now() - new Date(order.lastTrackingSyncAt).getTime();
    if (Number.isFinite(elapsed) && elapsed < minIntervalMs) {
      return { order, updated: false, emailSent: false };
    }
  }

  const snapshot = await fetchCarrierSnapshot(order.trackingNumber, order.trackingCarrier);
  if (!snapshot) {
    return { order, updated: false, emailSent: false };
  }

  const currentRank = ORDER_STATUS_RANK[order.status] ?? 0;
  const candidateStatus = snapshot.status;
  const candidateRank = candidateStatus ? ORDER_STATUS_RANK[candidateStatus] ?? 0 : -1;

  // Monotonic advancement: never move backwards, and allow out_for_delivery <-> ready_for_pickup lateral update
  const shouldAdvanceStatus =
    Boolean(candidateStatus) &&
    candidateStatus !== order.status &&
    (candidateRank > currentRank ||
      (candidateRank === currentRank &&
        (candidateStatus === 'ready_for_pickup' || candidateStatus === 'out_for_delivery')));

  const nextStatus: OrderStatus = shouldAdvanceStatus && candidateStatus ? candidateStatus : order.status;
  const latestNote = snapshot.checkpoints[0]?.message;

  const saved = await updateOrderDetails(order.id, {
    status: nextStatus,
    note: shouldAdvanceStatus ? latestNote : undefined,
    source: 'carrier',
    carrierEvents: snapshot.checkpoints.length > 0 ? snapshot.checkpoints : order.carrierEvents,
    lastTrackingSyncAt: new Date().toISOString(),
  });

  if (!saved) {
    return { order, updated: false, emailSent: false };
  }

  let emailSent = false;
  let finalSaved = saved;
  if (shouldAdvanceStatus) {
    const mailRes = await sendOrderStatusUpdateEmail(saved).catch(() => null);
    emailSent = Boolean(mailRes?.ok);
    if (emailSent) {
      const stamped = await updateOrderDetails(saved.id, {
        notifiedStatus: nextStatus,
        source: 'carrier',
      }).catch(() => null);
      if (stamped) finalSaved = stamped;
    }
  }

  return { order: finalSaved, updated: shouldAdvanceStatus, emailSent };
}
