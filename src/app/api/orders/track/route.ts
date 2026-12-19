import { NextRequest, NextResponse } from 'next/server';
import { getOrderByNumberAndEmail } from '@/lib/orders';
import { getTrackingProviderStatus, syncOrderCarrierTracking } from '@/lib/tracking-sync';
import { rateLimit } from '@/lib/security/rateLimit';
import { sanitizeEmail, sanitizeString } from '@/lib/security/sanitize';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const limiter = rateLimit(req, 20, 60000);
  if (!limiter.success) {
    return NextResponse.json(
      { error: 'Demasiadas consultas. Espera un minuto e inténtalo nuevamente.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const orderNumber = sanitizeString(body?.orderNumber, 40).toUpperCase();

    if (!orderNumber || orderNumber.length < 4) {
      return NextResponse.json(
        { error: 'Ingresa un número de pedido válido (ej: HACH-1234).' },
        { status: 400 }
      );
    }

    const email = sanitizeEmail(body?.email);
    const foundOrder = await getOrderByNumberAndEmail(orderNumber, email);

    if (!foundOrder) {
      // Uniform error message to avoid leaking whether an orderNumber exists
      return NextResponse.json(
        { error: 'No encontramos un pedido que coincida con ese número y correo.' },
        { status: 404 }
      );
    }

    // Automatically sync live courier checkpoints when a tracking provider is connected
    const forceSync = Boolean(body?.forceSync);
    const syncResult = await syncOrderCarrierTracking(foundOrder, {
      minIntervalMs: forceSync ? 60 * 1000 : 5 * 60 * 1000,
    }).catch(() => ({ order: foundOrder, updated: false, emailSent: false }));

    const order = syncResult.order;
    const provider = getTrackingProviderStatus();

    // Return ONLY safe non-PII tracking fields (no RUT, no street address, no phone)
    return NextResponse.json(
      {
        order: {
          orderNumber: order.orderNumber,
          date: order.date,
          status: order.status,
          paymentId: order.paymentId ? `••••${order.paymentId.slice(-4)}` : undefined,
          trackingNumber: order.trackingNumber,
          trackingCarrier: order.trackingCarrier || 'Blue Express',
          trackingUrl: order.trackingUrl,
          pickupInstructions: order.pickupInstructions,
          shippedAt: order.shippedAt,
          deliveredAt: order.deliveredAt,
          lastTrackingSyncAt: order.lastTrackingSyncAt,
          statusHistory: order.statusHistory || [{ status: order.status, at: order.date }],
          carrierEvents: order.carrierEvents || [],
          autoSyncActive: provider.configured,
          customerFirstName: order.customer.firstName,
          commune: order.customer.commune,
          region: order.customer.region,
          subtotal: order.subtotal,
          shippingCost: order.shippingCost,
          shippingMode: order.shippingMode || 'prepaid',
          discount: order.discount,
          total: order.total,
          items: order.items.map((item) => ({
            name: item.product?.name || 'Prenda Hachiko',
            size: item.selectedSize,
            color: item.selectedColor?.name || '',
            quantity: item.quantity,
            price: item.price,
          })),
        },
        checkedAt: new Date().toISOString(),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Verifica los datos ingresados.' },
      { status: 400 }
    );
  }
}
