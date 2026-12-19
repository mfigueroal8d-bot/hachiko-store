import { NextRequest, NextResponse } from 'next/server';
import { getAllOrders } from '@/lib/orders';
import { isAdminRequest } from '@/lib/security/auth';
import { isSupabaseConfigured } from '@/lib/supabase';
import { isMercadoPagoConfigured } from '@/lib/mercadopago';
import { getEmailConfigStatus } from '@/lib/mailer';
import { getSubscribers } from '@/lib/subscribers-store';
import { getTrackingProviderStatus } from '@/lib/tracking-sync';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const [orders, subsInfo] = await Promise.all([getAllOrders(), getSubscribers()]);
  const emailStatus = getEmailConfigStatus();
  const trackingStatus = getTrackingProviderStatus();

  return NextResponse.json({
    orders,
    subscribers: subsInfo.subscribers,
    status: {
      supabaseConnected: isSupabaseConfigured(),
      mercadoPagoConnected: isMercadoPagoConfigured(),
      emailConfigured: emailStatus.configured,
      emailProvider: emailStatus.provider,
      emailFrom: emailStatus.fromAddress,
      subscribersTableReady: subsInfo.tableReady,
      trackingConfigured: trackingStatus.configured,
      trackingProvider: trackingStatus.provider,
      trackingWebhookProtected: trackingStatus.webhookProtected,
    },
  });
}
