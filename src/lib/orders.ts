import fs from 'fs';
import path from 'path';
import { Order } from '@/types';
import { getSupabaseAdmin } from './supabase';

const ORDERS_FILE_PATH = path.join(process.cwd(), 'data', 'orders.json');

function ensureLocalStorage() {
  const dir = path.dirname(ORDERS_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(ORDERS_FILE_PATH)) {
    fs.writeFileSync(ORDERS_FILE_PATH, JSON.stringify([], null, 2), 'utf-8');
  }
}

/** Convert Order → DB row (snake_case) */
function orderToRow(order: Order) {
  return {
    id: order.id,
    order_number: order.orderNumber,
    date: order.date,
    items: order.items,
    subtotal: order.subtotal,
    shipping_cost: order.shippingCost,
    discount: order.discount,
    total: order.total,
    customer: order.customer,
    status: order.status,
    payment_method: order.paymentMethod,
    payment_id: order.paymentId ?? null,
    preference_id: order.preferenceId ?? null,
  };
}

/** Convert DB row → Order (camelCase) */
function rowToOrder(row: any): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    date: row.date,
    items: row.items || [],
    subtotal: row.subtotal,
    shippingCost: row.shipping_cost,
    discount: row.discount,
    total: row.total,
    customer: row.customer,
    status: row.status,
    paymentMethod: row.payment_method,
    paymentId: row.payment_id ?? undefined,
    preferenceId: row.preference_id ?? undefined,
  };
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
  // Sanitize identifier to prevent PostgREST filter injection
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

export async function saveOrder(order: Order): Promise<Order> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    ensureLocalStorage();
    const orders = await getAllOrders();
    const index = orders.findIndex((o) => o.id === order.id);
    if (index >= 0) {
      orders[index] = order;
    } else {
      orders.unshift(order);
    }
    fs.writeFileSync(ORDERS_FILE_PATH, JSON.stringify(orders, null, 2), 'utf-8');
    return order;
  }

  const row = orderToRow(order);
  const { data, error } = await supabase
    .from('orders')
    .upsert(row, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    console.error('Supabase error saving order:', error.message);
    throw new Error(error.message);
  }
  return rowToOrder(data);
}

export async function updateOrderStatus(
  orderId: string,
  status: Order['status'],
  paymentId?: string
): Promise<Order | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    ensureLocalStorage();
    const orders = await getAllOrders();
    const order = orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (order) {
      order.status = status;
      if (paymentId) order.paymentId = paymentId;
      fs.writeFileSync(ORDERS_FILE_PATH, JSON.stringify(orders, null, 2), 'utf-8');
      return order;
    }
    return null;
  }

  const existing = await getOrderById(orderId);
  if (!existing) return null;

  const updatePayload: Record<string, any> = { status };
  if (paymentId) updatePayload.payment_id = paymentId;

  const { data, error } = await supabase
    .from('orders')
    .update(updatePayload)
    .eq('id', existing.id)
    .select()
    .single();

  if (error || !data) {
    console.error('Supabase error updating order status:', error?.message);
    return null;
  }
  return rowToOrder(data);
}
