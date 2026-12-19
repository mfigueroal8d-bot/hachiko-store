import { NextRequest, NextResponse } from 'next/server';
import { getActiveTrackableOrders } from '@/lib/orders';
import { getTrackingProviderStatus, syncOrderCarrierTracking } from '@/lib/tracking-sync';
import { isAdminRequest } from '@/lib/security/auth';

export const dynamic = 'force-dynamic';

function isAuthorizedCronOrAdmin(req: NextRequest): boolean {
  if (isAdminRequest(req)) return true;
  const cronSecret = process.env.CRON_SECRET || '';
  if (!cronSecret) return false;
  const authHeader = req.headers.get('authorization') || '';
  return authHeader === `Bearer ${cronSecret}`;
}

async function handleSync(req: NextRequest) {
  if (!isAuthorizedCronOrAdmin(req)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const provider = getTrackingProviderStatus();
  if (!provider.configured) {
    return NextResponse.json({
      ok: false,
      provider: 'none',
      synced: 0,
      updated: 0,
      emailsSent: 0,
      message:
        'Para sincronizar automáticamente con Blue Express, agrega TRACKINGMORE_API_KEY, TRACK17_API_KEY o AFTERSHIP_API_KEY en Vercel.',
    });
  }

  const activeOrders = await getActiveTrackableOrders();
  let updatedCount = 0;
  let emailsSent = 0;

  for (const order of activeOrders) {
    const res = await syncOrderCarrierTracking(order, { force: true });
    if (res.updated) updatedCount++;
    if (res.emailSent) emailsSent++;
  }

  return NextResponse.json({
    ok: true,
    provider: provider.provider,
    checked: activeOrders.length,
    updated: updatedCount,
    emailsSent,
    message:
      updatedCount > 0
        ? `Se actualizaron ${updatedCount} pedido(s) desde ${provider.provider.toUpperCase()} (${emailsSent} correo(s) enviados).`
        : `Se revisaron ${activeOrders.length} envío(s) activos; sin cambios nuevos por ahora.`,
  });
}

export async function GET(req: NextRequest) {
  return handleSync(req);
}

export async function POST(req: NextRequest) {
  return handleSync(req);
}
