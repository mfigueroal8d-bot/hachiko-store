import { NextRequest, NextResponse } from 'next/server';
import { getAllOrders } from '@/lib/orders';
import { isAdminRequest } from '@/lib/security/auth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { isMercadoPagoConfigured } from '@/lib/mercadopago';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const orders = await getAllOrders();
  return NextResponse.json({
    orders,
    status: {
      supabaseConnected: isSupabaseConfigured(),
      mercadoPagoConnected: isMercadoPagoConfigured(),
    },
  });
}
