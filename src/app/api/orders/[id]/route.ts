import { NextRequest, NextResponse } from 'next/server';
import { getOrderById, updateOrderStatus } from '@/lib/orders';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  const order = getOrderById(id);
  if (!order) {
    return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 });
  }
  return NextResponse.json({ order });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  const body = await req.json();
  const { status, paymentId } = body;

  const updated = updateOrderStatus(id, status, paymentId);
  if (!updated) {
    return NextResponse.json({ error: 'No se pudo actualizar la orden' }, { status: 404 });
  }
  return NextResponse.json({ success: true, order: updated });
}
