import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { CarrierCheckpoint, Order, OrderStatus, OrderStatusEvent, ShippingPaymentMode } from '@/types';
import { getSupabaseAdmin } from './supabase';

const ORDERS_FILE_PATH = path.join(process.cwd(), 'data', 'orders.json');
const DEFAULT_CARRIER = 'Blue Express';

export const VALID_ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'approved',
  'in_process',
  'ready_to_ship',
  'shipped',
  'out_for_delivery',
  'ready_for_pickup',
  'delivered',
  'rejected',
];

export const ORDER_STATUS_RANK: Record<OrderStatus, number> = {
  pending: 0,
  approved: 1,
  in_process: 2,
  ready_to_ship: 3,
  shipped: 4,
  out_for_delivery: 5,
  ready_for_pickup: 5,
  delivered: 6,
  rejected: -1,
};

export const VALID_SHIPPING_MODES: ShippingPaymentMode[] = [
  'prepaid',
  'por_pagar',
  'pickup_concepcion',
  'delivery_arauco',
];

export function normalizeShippingMode(mode: unknown): ShippingPaymentMode {
  if (typeof mode === 'string' && (VALID_SHIPPING_MODES as string[]).includes(mode)) {
    return mode as ShippingPaymentMode;
  }
  return 'prepaid';
}

export function getShippingModeLabel(mode?: ShippingPaymentMode, shippingCost?: number): string {
  switch (mode) {
    case 'por_pagar':
      return 'Blue Express — Por pagar en destino';
    case 'pickup_concepcion':
      return 'Retiro Espacio Huellas Concepción (Castellón #396, 2° piso)';
    case 'delivery_arauco':
      return 'Delivery Gratuito — Ciudad de Arauco (fines de semana)';
    default:
      return shippingCost === 0
        ? 'Blue Express — Envío gratis (compra desde $69.990)'
        : 'Blue Express — Pago anticipado';
  }
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pedido recibido (Pendiente de pago)',
  approved: 'Pago confirmado',
  in_process: 'En preparación',
  ready_to_ship: 'Listo para envío',
  shipped: 'Enviado (Blue Express)',
  out_for_delivery: 'En reparto hoy',
  ready_for_pickup: 'Listo para retiro',
  delivered: 'Entregado',
  rejected: 'Pago rechazado / cancelado',
};

export function buildDefaultTrackingUrl(trackingNumber?: string, carrier?: string): string | undefined {
  const code = (trackingNumber || '').trim();
  if (!code) return undefined;
  const c = (carrier || DEFAULT_CARRIER).toLowerCase();
  if (c.includes('blue')) {
    return `https://www.blue.cl/seguimiento/?n_seguimiento=${encodeURIComponent(code)}`;
  }
  if (c.includes('starken')) {
    return `https://www.starken.cl/seguimiento?codigo=${encodeURIComponent(code)}`;
  }
  if (c.includes('chilexpress')) {
    return `https://www.chilexpress.cl/Views/ChilexpressCL/Resultado-busqueda.aspx?DATA=${encodeURIComponent(code)}`;
  }
  return `https://www.blue.cl/seguimiento/?n_seguimiento=${encodeURIComponent(code)}`;
}

function toLegacyDbStatus(status: OrderStatus): string {
  if (status === 'ready_to_ship') return 'in_process';
  if (status === 'out_for_delivery' || status === 'ready_for_pickup') return 'shipped';
  return status;
}

function ensureLocalStorage() {
  const dir = path.dirname(ORDERS_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(ORDERS_FILE_PATH)) {
    fs.writeFileSync(ORDERS_FILE_PATH, JSON.stringify([], null, 2), 'utf-8');
  }
}

interface TrackingMeta {
  detailedStatus?: OrderStatus;
  shippingMode?: ShippingPaymentMode;
  trackingNumber?: string;
  trackingCarrier?: string;
  trackingUrl?: string;
  pickupInstructions?: string;
  shippedAt?: string;
  deliveredAt?: string;
  lastTrackingSyncAt?: string;
  confirmationEmailSentAt?: string;
  notifiedStatuses?: OrderStatus[];
  lastEmailSentAt?: string;
  lastEmailStatus?: OrderStatus;
  statusHistory?: OrderStatusEvent[];
  carrierEvents?: CarrierCheckpoint[];
}

export function hasOrderBeenPaid(order: Order): boolean {
  if (order.confirmationEmailSentAt) return true;
  if (
    order.status === 'approved' ||
    order.status === 'ready_to_ship' ||
    order.status === 'shipped' ||
    order.status === 'out_for_delivery' ||
    order.status === 'ready_for_pickup' ||
    order.status === 'delivered'
  ) {
    return true;
  }
  return Boolean(order.statusHistory?.some((e) => e.status === 'approved'));
}

function buildTrackingMeta(order: Order): TrackingMeta {
  return {
    detailedStatus: order.status,
    shippingMode: order.shippingMode || 'prepaid',
    trackingNumber: order.trackingNumber,
    trackingCarrier: order.trackingCarrier || (order.trackingNumber ? DEFAULT_CARRIER : undefined),
    trackingUrl:
      order.trackingUrl ||
      (order.trackingNumber
        ? buildDefaultTrackingUrl(order.trackingNumber, order.trackingCarrier)
        : undefined),
    pickupInstructions: order.pickupInstructions,
    shippedAt: order.shippedAt,
    deliveredAt: order.deliveredAt,
    lastTrackingSyncAt: order.lastTrackingSyncAt,
    confirmationEmailSentAt: order.confirmationEmailSentAt,
    notifiedStatuses: order.notifiedStatuses,
    lastEmailSentAt: order.lastEmailSentAt,
    lastEmailStatus: order.lastEmailStatus,
    statusHistory: order.statusHistory,
    carrierEvents: order.carrierEvents,
  };
}

/** Convert Order → DB row (snake_case). Stores rich tracking metadata in JSONB safely as well. */
function orderToRow(
  order: Order,
  opts: { includeTrackingColumns: boolean; useLegacyStatus: boolean }
) {
  const trackingMeta = buildTrackingMeta(order);
  const cleanCustomer = { ...order.customer } as Record<string, any>;
  delete cleanCustomer._tracking;

  const base: Record<string, any> = {
    id: order.id,
    order_number: order.orderNumber,
    date: order.date,
    items: order.items,
    subtotal: order.subtotal,
    shipping_cost: order.shippingCost,
    discount: order.discount,
    total: order.total,
    // Always preserve _tracking in customer JSONB so carrierEvents, pickupInstructions & detailedStatus persist even before SQL migrations
    customer: { ...cleanCustomer, _tracking: trackingMeta },
    status: opts.useLegacyStatus ? toLegacyDbStatus(order.status) : order.status,
    payment_method: order.paymentMethod,
    payment_id: order.paymentId ?? null,
    preference_id: order.preferenceId ?? null,
  };

  if (opts.includeTrackingColumns) {
    base.tracking_number = trackingMeta.trackingNumber ?? null;
    base.tracking_carrier = trackingMeta.trackingCarrier ?? DEFAULT_CARRIER;
    base.tracking_url = trackingMeta.trackingUrl ?? null;
    base.shipped_at = trackingMeta.shippedAt ?? null;
    base.delivered_at = trackingMeta.deliveredAt ?? null;
    base.status_history = trackingMeta.statusHistory ?? [];
  }

  return base;
}

/** Convert DB row → Order (camelCase) */
function rowToOrder(row: any): Order {
  const rawCustomer = (
    row.customer && typeof row.customer === 'object' ? { ...row.customer } : {}
  ) as Record<string, any>;
  const fallbackMeta: TrackingMeta =
    rawCustomer._tracking && typeof rawCustomer._tracking === 'object'
      ? rawCustomer._tracking
      : {};
  delete rawCustomer._tracking;

  const dbStatus = (row.status || 'pending') as OrderStatus;
  const detailedStatus: OrderStatus =
    fallbackMeta.detailedStatus && VALID_ORDER_STATUSES.includes(fallbackMeta.detailedStatus)
      ? fallbackMeta.detailedStatus
      : dbStatus;

  const trackingNumber = row.tracking_number ?? fallbackMeta.trackingNumber ?? undefined;
  const trackingCarrier =
    row.tracking_carrier ??
    fallbackMeta.trackingCarrier ??
    (trackingNumber ? DEFAULT_CARRIER : undefined);
  const trackingUrl =
    row.tracking_url ??
    fallbackMeta.trackingUrl ??
    (trackingNumber ? buildDefaultTrackingUrl(trackingNumber, trackingCarrier) : undefined);
  const shippedAt = row.shipped_at ?? fallbackMeta.shippedAt ?? undefined;
  const deliveredAt = row.delivered_at ?? fallbackMeta.deliveredAt ?? undefined;
  const lastTrackingSyncAt = fallbackMeta.lastTrackingSyncAt ?? undefined;
  const confirmationEmailSentAt = fallbackMeta.confirmationEmailSentAt ?? undefined;
  const notifiedStatuses = Array.isArray(fallbackMeta.notifiedStatuses)
    ? (fallbackMeta.notifiedStatuses.filter((s) =>
        VALID_ORDER_STATUSES.includes(s as OrderStatus)
      ) as OrderStatus[])
    : confirmationEmailSentAt
    ? (['approved'] as OrderStatus[])
    : [];
  const lastEmailSentAt = fallbackMeta.lastEmailSentAt ?? confirmationEmailSentAt ?? undefined;
  const lastEmailStatus =
    fallbackMeta.lastEmailStatus && VALID_ORDER_STATUSES.includes(fallbackMeta.lastEmailStatus)
      ? fallbackMeta.lastEmailStatus
      : confirmationEmailSentAt
      ? 'approved'
      : undefined;
  const pickupInstructions = fallbackMeta.pickupInstructions ?? undefined;
  const carrierEvents = Array.isArray(fallbackMeta.carrierEvents)
    ? fallbackMeta.carrierEvents
    : [];

  const rawHistory =
    Array.isArray(row.status_history) && row.status_history.length > 0
      ? row.status_history
      : Array.isArray(fallbackMeta.statusHistory) && fallbackMeta.statusHistory.length > 0
      ? fallbackMeta.statusHistory
      : [{ status: detailedStatus, at: row.date || row.created_at || new Date().toISOString() }];

  return {
    id: row.id,
    orderNumber: row.order_number,
    date: row.date,
    items: row.items || [],
    subtotal: row.subtotal,
    shippingCost: row.shipping_cost,
    shippingMode: normalizeShippingMode(fallbackMeta.shippingMode),
    discount: row.discount,
    total: row.total,
    customer: rawCustomer as Order['customer'],
    status: detailedStatus,
    paymentMethod: row.payment_method,
    paymentId: row.payment_id ?? undefined,
    preferenceId: row.preference_id ?? undefined,
    trackingNumber: trackingNumber || undefined,
    trackingCarrier: trackingCarrier || undefined,
    trackingUrl: trackingUrl || undefined,
    pickupInstructions: pickupInstructions || undefined,
    shippedAt: shippedAt || undefined,
    deliveredAt: deliveredAt || undefined,
    lastTrackingSyncAt: lastTrackingSyncAt || undefined,
    confirmationEmailSentAt: confirmationEmailSentAt || undefined,
    notifiedStatuses,
    lastEmailSentAt: lastEmailSentAt || undefined,
    lastEmailStatus,
    statusHistory: rawHistory,
    carrierEvents,
  };
}

function isSchemaFallbackError(message?: string): boolean {
  if (!message) return false;
  return /column.*does not exist|schema cache|Could not find the '.*' column|orders_status_check|violates check constraint/i.test(
    message
  );
}

export async function getAllOrders(): Promise<Order[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    try {
      ensureLocalStorage();
      return JSON.parse(fs.readFileSync(ORDERS_FILE_PATH, 'utf-8'));
    } catch {
      return [];
    }
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('date', { ascending: false });

  if (error) {
    console.error('Supabase error fetching orders:', error.message);
    return [];
  }
  return (data || []).map(rowToOrder);
}

export async function getOrderById(id: string): Promise<Order | null> {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) return null;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const orders = await getAllOrders();
    return orders.find((o) => o.id === safeId || o.orderNumber === safeId) || null;
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .or(`id.eq.${safeId},order_number.eq.${safeId}`)
    .limit(1)
    .single();

  if (error || !data) return null;
  return rowToOrder(data);
}

/** Matches ONLY exact internal order ID (never 4-digit orderNumber). */
export async function getOrderByExactId(id: string): Promise<Order | null> {
  const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId || !safeId.startsWith('order_')) return null;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const orders = await getAllOrders();
    return orders.find((o) => o.id === safeId) || null;
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('id', safeId)
    .limit(1)
    .single();

  if (error || !data) return null;
  return rowToOrder(data);
}

/** Find an order by its carrier tracking number (used by automatic tracking webhooks). */
export async function getOrderByTrackingNumber(trackingNumber: string): Promise<Order | null> {
  const clean = trackingNumber.trim();
  if (!clean) return null;

  const all = await getAllOrders();
  const targetLower = clean.toLowerCase();
  return (
    all.find(
      (o) => o.trackingNumber && o.trackingNumber.trim().toLowerCase() === targetLower
    ) || null
  );
}

/** Returns all active orders that have a carrier tracking number and are not yet delivered/rejected. */
export async function getActiveTrackableOrders(): Promise<Order[]> {
  const all = await getAllOrders();
  return all.filter(
    (o) =>
      Boolean(o.trackingNumber && o.trackingNumber.trim()) &&
      o.status !== 'delivered' &&
      o.status !== 'rejected'
  );
}

/** Secure customer lookup: requires BOTH matching order number and buyer email. */
export async function getOrderByNumberAndEmail(
  orderNumberOrId: string,
  email: string
): Promise<Order | null> {
  const safeOrderKey = orderNumberOrId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const normalizedEmail = email.trim().toLowerCase();
  if (!safeOrderKey || !normalizedEmail) return null;

  let order = await getOrderById(safeOrderKey);
  if (!order && safeOrderKey !== orderNumberOrId.trim()) {
    order = await getOrderById(orderNumberOrId.trim());
  }
  if (!order) return null;

  const storedEmail = (order.customer?.email || '').trim().toLowerCase();
  if (!storedEmail) return null;

  const a = crypto.createHash('sha256').update(storedEmail).digest();
  const b = crypto.createHash('sha256').update(normalizedEmail).digest();
  if (!crypto.timingSafeEqual(a, b)) return null;

  return order;
}

export async function saveOrder(order: Order): Promise<Order> {
  const withHistory: Order = {
    ...order,
    statusHistory:
      order.statusHistory && order.statusHistory.length > 0
        ? order.statusHistory
        : [{ status: order.status, at: order.date || new Date().toISOString(), source: 'system' }],
  };

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    ensureLocalStorage();
    const orders = await getAllOrders();
    const index = orders.findIndex((o) => o.id === withHistory.id);
    if (index >= 0) {
      orders[index] = withHistory;
    } else {
      orders.unshift(withHistory);
    }
    fs.writeFileSync(ORDERS_FILE_PATH, JSON.stringify(orders, null, 2), 'utf-8');
    return withHistory;
  }

  // Attempt full native schema write first
  let { data, error } = await supabase
    .from('orders')
    .upsert(
      orderToRow(withHistory, { includeTrackingColumns: true, useLegacyStatus: false }),
      { onConflict: 'id' }
    )
    .select()
    .single();

  // Graceful fallback if live DB hasn't run the new columns / CHECK constraint migration yet
  if (error && isSchemaFallbackError(error.message)) {
    const fallback = await supabase
      .from('orders')
      .upsert(
        orderToRow(withHistory, { includeTrackingColumns: false, useLegacyStatus: true }),
        { onConflict: 'id' }
      )
      .select()
      .single();
    data = fallback.data;
    error = fallback.error;
  }

  if (error) {
    console.error('Supabase error saving order:', error.message);
    throw new Error(error.message);
  }
  return rowToOrder(data);
}

export interface OrderUpdatePatch {
  status?: OrderStatus;
  paymentId?: string;
  trackingNumber?: string;
  trackingCarrier?: string;
  trackingUrl?: string;
  pickupInstructions?: string;
  note?: string;
  source?: OrderStatusEvent['source'];
  carrierEvents?: CarrierCheckpoint[];
  lastTrackingSyncAt?: string;
  confirmationEmailSentAt?: string;
  notifiedStatus?: OrderStatus;
  lastEmailSentAt?: string;
}

export async function updateOrderDetails(
  orderId: string,
  patch: OrderUpdatePatch
): Promise<Order | null> {
  const existing = await getOrderById(orderId);
  if (!existing) return null;

  const nowIso = new Date().toISOString();
  const nextStatus = patch.status ?? existing.status;
  const statusChanged = nextStatus !== existing.status;

  const nextTrackingNumber =
    patch.trackingNumber !== undefined
      ? patch.trackingNumber.trim() || undefined
      : existing.trackingNumber;
  const nextTrackingCarrier =
    patch.trackingCarrier !== undefined
      ? patch.trackingCarrier.trim() || DEFAULT_CARRIER
      : existing.trackingCarrier || (nextTrackingNumber ? DEFAULT_CARRIER : undefined);
  const nextTrackingUrl =
    patch.trackingUrl !== undefined
      ? patch.trackingUrl.trim() ||
        (nextTrackingNumber
          ? buildDefaultTrackingUrl(nextTrackingNumber, nextTrackingCarrier)
          : undefined)
      : patch.trackingNumber !== undefined
      ? nextTrackingNumber
        ? buildDefaultTrackingUrl(nextTrackingNumber, nextTrackingCarrier)
        : undefined
      : existing.trackingUrl;
  const nextPickupInstructions =
    patch.pickupInstructions !== undefined
      ? patch.pickupInstructions.trim() || undefined
      : existing.pickupInstructions;

  const history: OrderStatusEvent[] = Array.isArray(existing.statusHistory)
    ? [...existing.statusHistory]
    : [{ status: existing.status, at: existing.date || nowIso, source: 'system' }];

  if (statusChanged) {
    history.push({
      status: nextStatus,
      at: nowIso,
      source: patch.source || 'admin',
      ...(patch.note ? { note: patch.note } : {}),
    });
  } else if (
    patch.trackingNumber !== undefined &&
    patch.trackingNumber.trim() !== (existing.trackingNumber || '')
  ) {
    history.push({
      status: nextStatus,
      at: nowIso,
      source: patch.source || 'admin',
      note: nextTrackingNumber
        ? `N° de seguimiento asignado (${nextTrackingCarrier || DEFAULT_CARRIER}): ${nextTrackingNumber}`
        : 'Seguimiento actualizado',
    });
  }

  const existingNotified: OrderStatus[] = Array.isArray(existing.notifiedStatuses)
    ? [...existing.notifiedStatuses]
    : existing.confirmationEmailSentAt
    ? ['approved']
    : [];
  if (patch.notifiedStatus && !existingNotified.includes(patch.notifiedStatus)) {
    existingNotified.push(patch.notifiedStatus);
  }

  const updatedOrder: Order = {
    ...existing,
    status: nextStatus,
    paymentId: patch.paymentId ?? existing.paymentId,
    trackingNumber: nextTrackingNumber,
    trackingCarrier: nextTrackingCarrier,
    trackingUrl: nextTrackingUrl,
    pickupInstructions: nextPickupInstructions,
    shippedAt:
      (nextStatus === 'shipped' || nextStatus === 'out_for_delivery' || nextStatus === 'ready_for_pickup') &&
      !existing.shippedAt
        ? nowIso
        : existing.shippedAt,
    deliveredAt:
      nextStatus === 'delivered' && !existing.deliveredAt ? nowIso : existing.deliveredAt,
    lastTrackingSyncAt: patch.lastTrackingSyncAt ?? existing.lastTrackingSyncAt,
    confirmationEmailSentAt:
      patch.confirmationEmailSentAt ?? existing.confirmationEmailSentAt,
    notifiedStatuses: existingNotified,
    lastEmailSentAt: patch.lastEmailSentAt ?? (patch.notifiedStatus ? nowIso : existing.lastEmailSentAt),
    lastEmailStatus: patch.notifiedStatus ?? existing.lastEmailStatus,
    statusHistory: history,
    carrierEvents: patch.carrierEvents ?? existing.carrierEvents ?? [],
  };

  return saveOrder(updatedOrder);
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  paymentId?: string,
  source: OrderStatusEvent['source'] = 'mercadopago'
): Promise<Order | null> {
  return updateOrderDetails(orderId, { status, paymentId, source });
}
