import { Order } from '@/types';
import fs from 'fs';
import path from 'path';

const ORDERS_FILE_PATH = path.join(process.cwd(), 'data', 'orders.json');

// Ensure data folder exists
function ensureStorage() {
  const dir = path.dirname(ORDERS_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(ORDERS_FILE_PATH)) {
    fs.writeFileSync(ORDERS_FILE_PATH, JSON.stringify([], null, 2), 'utf-8');
  }
}

export function getAllOrders(): Order[] {
  try {
    ensureStorage();
    const data = fs.readFileSync(ORDERS_FILE_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading orders file:', err);
    return [];
  }
}

export function getOrderById(id: string): Order | null {
  const orders = getAllOrders();
  return orders.find((o) => o.id === id || o.orderNumber === id) || null;
}

export function saveOrder(order: Order): Order {
  ensureStorage();
  const orders = getAllOrders();
  const index = orders.findIndex((o) => o.id === order.id);
  if (index >= 0) {
    orders[index] = order;
  } else {
    orders.unshift(order);
  }
  fs.writeFileSync(ORDERS_FILE_PATH, JSON.stringify(orders, null, 2), 'utf-8');
  return order;
}

export function updateOrderStatus(orderId: string, status: Order['status'], paymentId?: string): Order | null {
  ensureStorage();
  const orders = getAllOrders();
  const order = orders.find((o) => o.id === orderId || o.orderNumber === orderId);
  if (order) {
    order.status = status;
    if (paymentId) order.paymentId = paymentId;
    fs.writeFileSync(ORDERS_FILE_PATH, JSON.stringify(orders, null, 2), 'utf-8');
    return order;
  }
  return null;
}
