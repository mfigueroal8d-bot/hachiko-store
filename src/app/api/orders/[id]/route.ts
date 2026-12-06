import { NextRequest, NextResponse } from 'next/server';
import { getOrderById, updateOrderStatus } from '@/lib/orders';
import { isAdminRequest } from '@/lib/security/auth';
import { getPaymentInfo, isMercadoPagoConfigured } from '@/lib/mercadopago';
import { Order } from '@/types';

const VALID_STATUSES: Order['status'][] = [
  'pending',
  'approved',
  'in_process',
  'rejected',
  'shipped',
  'delivered',
];

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  const order = await getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 });
  }
  return NextResponse.json({ order });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  const body = await req.json();
  const { status, paymentId } = body as { status?: Order['status']; paymentId?: string };

  const adminAuthenticated = isAdminRequest(req);

  if (adminAuthenticated) {
    if (!status || !VALID_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Estado de orden inválido' }, { status: 400 });
    }
    const updated = await updateOrderStatus(id, status, paymentId);
    if (!updated) {
      return NextResponse.json({ error: 'No se pudo actualizar la orden' }, { status: 404 });
    }
    return NextResponse.json({ success: true, order: updated });
  }

  // Non-admin callers (e.g. Mercado Pago return URL) can only confirm payment with verified MP data or simulated order
  const existing = await getOrderById(id);
  if (!existing) {
    return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 });
  }

  if (existing.paymentMethod === 'simulated' && paymentId?.startsWith('SIM-')) {
    const updated = await updateOrderStatus(id, 'approved', paymentId);
    return NextResponse.json({ success: true, order: updated });
  }

  if (isMercadoPagoConfigured() && paymentId) {
    const paymentInfo = await getPaymentInfo(paymentId);
    if (
      paymentInfo &&
      paymentInfo.external_reference === existing.id &&
      paymentInfo.status === 'approved'
    ) {
      const updated = await updateOrderStatus(id, 'approved', paymentId);
      return NextResponse.json({ success: true, order: updated });
    }
  }

  return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
}
