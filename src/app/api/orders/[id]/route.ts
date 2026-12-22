import { NextRequest, NextResponse } from 'next/server';
import {
  getOrderById,
  getOrderByExactId,
  hasOrderBeenPaid,
  updateOrderDetails,
  updateOrderStatus,
  VALID_ORDER_STATUSES,
} from '@/lib/orders';
import { isAdminRequest, verifyOrderReceiptToken } from '@/lib/security/auth';
import { getPaymentInfo, isMercadoPagoConfigured } from '@/lib/mercadopago';
import {
  sendOrderConfirmationEmails,
  sendOrderStatusUpdateEmail,
} from '@/lib/mailer';
import { registerCarrierTracking } from '@/lib/tracking-sync';
import { sanitizeString, sanitizeUrl } from '@/lib/security/sanitize';
import { rateLimit } from '@/lib/security/rateLimit';
import { Order, OrderStatus } from '@/types';

export const dynamic = 'force-dynamic';

function maskRut(rut?: string): string {
  if (!rut) return '';
  const clean = rut.trim();
  if (clean.length <= 4) return '••••';
  return `••••${clean.slice(-4)}`;
}

function sanitizeReceiptOrder(order: Order) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    date: order.date,
    items: order.items,
    subtotal: order.subtotal,
    shippingCost: order.shippingCost,
    shippingMode: order.shippingMode || 'prepaid',
    discount: order.discount,
    total: order.total,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentId: order.paymentId,
    trackingNumber: order.trackingNumber,
    trackingCarrier: order.trackingCarrier,
    trackingUrl: order.trackingUrl,
    pickupInstructions: order.pickupInstructions,
    shippedAt: order.shippedAt,
    deliveredAt: order.deliveredAt,
    lastTrackingSyncAt: order.lastTrackingSyncAt,
    statusHistory: order.statusHistory,
    carrierEvents: order.carrierEvents,
    customer: {
      firstName: order.customer.firstName,
      lastName: order.customer.lastName,
      rut: maskRut(order.customer.rut),
      email: order.customer.email,
      phone: order.customer.phone,
      address: order.customer.address,
      apartment: order.customer.apartment,
      commune: order.customer.commune,
      region: order.customer.region,
    },
  };
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;

  // Admin can inspect any order by id or orderNumber
  if (isAdminRequest(req)) {
    const order = await getOrderById(id);
    if (!order) {
      return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 });
    }
    return NextResponse.json(
      { order },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Public receipt access requires exact internal order ID + HMAC-signed receipt token (prevents IDOR/PII scraping)
  const limiter = rateLimit(req, 20, 60000);
  if (!limiter.success) {
    return NextResponse.json({ error: 'Demasiadas solicitudes.' }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const token = searchParams.get('token');

  if (!id || !id.startsWith('order_') || !verifyOrderReceiptToken(id, token)) {
    return NextResponse.json(
      { error: 'No autorizado. Usa la página de seguimiento con tu N° de pedido y correo.' },
      { status: 401 }
    );
  }

  const order = await getOrderByExactId(id);
  if (!order) {
    return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 });
  }

  return NextResponse.json(
    { order: sanitizeReceiptOrder(order) },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  const body = await req.json();
  const {
    status,
    paymentId,
    trackingNumber,
    trackingCarrier,
    trackingUrl,
    pickupInstructions,
    note,
    notifyCustomer,
    resendEmail,
    receiptToken,
  } = body as {
    status?: OrderStatus;
    paymentId?: string;
    trackingNumber?: string;
    trackingCarrier?: string;
    trackingUrl?: string;
    pickupInstructions?: string;
    note?: string;
    notifyCustomer?: boolean;
    resendEmail?: boolean;
    receiptToken?: string;
  };

  const adminAuthenticated = isAdminRequest(req);

  if (adminAuthenticated) {
    if (status !== undefined && !VALID_ORDER_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Estado de orden inválido' }, { status: 400 });
    }

    const previous = await getOrderById(id);
    if (!previous) {
      return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 });
    }

    const cleanTrackingNumber =
      trackingNumber !== undefined ? sanitizeString(trackingNumber, 80) : undefined;
    const cleanTrackingCarrier =
      trackingCarrier !== undefined ? sanitizeString(trackingCarrier, 50) : undefined;
    const cleanTrackingUrl =
      trackingUrl !== undefined
        ? trackingUrl.trim()
          ? sanitizeUrl(trackingUrl, 400)
          : ''
        : undefined;
    const cleanPickup =
      pickupInstructions !== undefined ? sanitizeString(pickupInstructions, 200) : undefined;
    const cleanNote = note !== undefined ? sanitizeString(note, 200) : undefined;

    // Enforce manual Blue Express tracking number before marking a Blue Express order as 'shipped'
    const isBlueExpressOrder =
      !previous.shippingMode ||
      previous.shippingMode === 'prepaid' ||
      previous.shippingMode === 'por_pagar';
    const effectiveTrackingNumber =
      cleanTrackingNumber !== undefined
        ? cleanTrackingNumber.trim()
        : (previous.trackingNumber || '').trim();
    if (status === 'shipped' && isBlueExpressOrder && !effectiveTrackingNumber) {
      return NextResponse.json(
        {
          error:
            'Para marcar el pedido como Enviado debes ingresar el número de seguimiento manual de Blue Express.',
          requiresTracking: true,
        },
        { status: 400 }
      );
    }

    const updated = await updateOrderDetails(id, {
      status,
      paymentId: paymentId ? sanitizeString(paymentId, 80) : undefined,
      trackingNumber: cleanTrackingNumber,
      trackingCarrier: cleanTrackingCarrier,
      trackingUrl: cleanTrackingUrl,
      pickupInstructions: cleanPickup,
      note: cleanNote,
      source: 'admin',
    });

    if (!updated) {
      return NextResponse.json({ error: 'No se pudo actualizar la orden' }, { status: 404 });
    }

    const statusChanged = status !== undefined && status !== previous.status;
    const trackingAdded =
      cleanTrackingNumber !== undefined &&
      cleanTrackingNumber.length > 0 &&
      cleanTrackingNumber !== (previous.trackingNumber || '');

    // Automatically register new tracking code with TrackingMore / 17TRACK / AfterShip if configured
    if (trackingAdded) {
      await registerCarrierTracking(updated).catch(() => null);
    }

    let emailSent = false;
    let emailError: string | undefined;
    let finalOrder = updated;

    if (notifyCustomer !== false && (statusChanged || trackingAdded || resendEmail)) {
      if (updated.status === 'approved' && !previous.confirmationEmailSentAt) {
        const res = await sendOrderConfirmationEmails(updated).catch((err) => ({
          customerResult: { ok: false, provider: 'none' as const, error: err?.message || 'Error enviando correo' },
          ownerResult: { ok: false, provider: 'none' as const, error: err?.message || 'Error enviando correo' },
        }));
        emailSent = Boolean(res.customerResult?.ok);
        emailError = res.customerResult?.ok ? undefined : res.customerResult?.error;
        if (res.customerResult?.ok || res.ownerResult?.ok) {
          const stamped = await updateOrderDetails(id, {
            confirmationEmailSentAt: new Date().toISOString(),
            notifiedStatus: res.customerResult?.ok ? 'approved' : undefined,
            source: 'admin',
          }).catch(() => null);
          if (stamped) finalOrder = stamped;
        }
      } else {
        const res = await sendOrderStatusUpdateEmail(updated).catch((err) => ({
          ok: false,
          provider: 'none' as const,
          error: err?.message || 'Error enviando correo',
        }));
        emailSent = Boolean(res.ok);
        emailError = res.ok ? undefined : res.error;
        if (res.ok) {
          const stamped = await updateOrderDetails(id, {
            notifiedStatus: updated.status,
            source: 'admin',
          }).catch(() => null);
          if (stamped) finalOrder = stamped;
        }
      }
    }

    return NextResponse.json({
      success: true,
      order: finalOrder,
      emailSent,
      emailError,
    });
  }

  // Non-admin confirmation from Mercado Pago success redirect requires exact ID + signed receiptToken
  const limiter = rateLimit(req, 15, 60000);
  if (!limiter.success) {
    return NextResponse.json({ error: 'Demasiadas solicitudes.' }, { status: 429 });
  }

  if (!id || !id.startsWith('order_') || !verifyOrderReceiptToken(id, receiptToken)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const existing = await getOrderByExactId(id);
  if (!existing) {
    return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 });
  }

  if (
    !isMercadoPagoConfigured() &&
    existing.paymentMethod === 'simulated' &&
    paymentId?.startsWith('SIM-')
  ) {
    const alreadyPaid = hasOrderBeenPaid(existing);
    const updated = alreadyPaid
      ? existing
      : await updateOrderStatus(id, 'approved', paymentId);
    if (updated && !updated.confirmationEmailSentAt) {
      const emailResults = await sendOrderConfirmationEmails(updated).catch((err) => {
        console.error('Error sending simulated order emails:', err);
        return null;
      });
      if (emailResults?.customerResult?.ok || emailResults?.ownerResult?.ok) {
        await updateOrderDetails(id, {
          confirmationEmailSentAt: new Date().toISOString(),
          source: 'system',
        }).catch(console.error);
      }
    }
    return NextResponse.json({
      success: true,
      order: updated ? sanitizeReceiptOrder(updated) : null,
    });
  }

  if (isMercadoPagoConfigured() && paymentId) {
    const paymentInfo = await getPaymentInfo(paymentId);
    if (paymentInfo && paymentInfo.external_reference === existing.id) {
      if (paymentInfo.status === 'approved') {
        const alreadyPaid = hasOrderBeenPaid(existing);
        const targetOrder = alreadyPaid
          ? existing
          : await updateOrderStatus(id, 'approved', paymentId, 'mercadopago');

        if (targetOrder && !targetOrder.confirmationEmailSentAt) {
          const emailResults = await sendOrderConfirmationEmails(targetOrder).catch((err) => {
            console.error('Error sending order confirmation emails (success redirect):', err);
            return null;
          });
          if (emailResults?.customerResult?.ok || emailResults?.ownerResult?.ok) {
            await updateOrderDetails(id, {
              confirmationEmailSentAt: new Date().toISOString(),
              notifiedStatus: emailResults?.customerResult?.ok ? 'approved' : undefined,
              source: 'mercadopago',
            }).catch(console.error);
          } else if (emailResults) {
            console.error('Order confirmation emails failed (success redirect):', {
              orderNumber: targetOrder.orderNumber,
              customerError: emailResults.customerResult?.error,
              ownerError: emailResults.ownerResult?.error,
            });
          }
        }

        return NextResponse.json({
          success: true,
          order: targetOrder ? sanitizeReceiptOrder(targetOrder) : null,
        });
      }

      if (
        (paymentInfo.status === 'rejected' || paymentInfo.status === 'cancelled') &&
        !hasOrderBeenPaid(existing)
      ) {
        const targetOrder =
          existing.status === 'rejected'
            ? existing
            : await updateOrderStatus(id, 'rejected', paymentId, 'mercadopago');
        if (targetOrder && !targetOrder.notifiedStatuses?.includes('rejected')) {
          const mailRes = await sendOrderStatusUpdateEmail(targetOrder).catch(() => null);
          if (mailRes?.ok) {
            await updateOrderDetails(id, {
              notifiedStatus: 'rejected',
              source: 'mercadopago',
            }).catch(console.error);
          }
        }
        return NextResponse.json({
          success: true,
          order: targetOrder ? sanitizeReceiptOrder(targetOrder) : null,
        });
      }

      if (
        (paymentInfo.status === 'pending' || paymentInfo.status === 'in_process') &&
        !hasOrderBeenPaid(existing)
      ) {
        const targetOrder =
          existing.paymentId === paymentId
            ? existing
            : await updateOrderDetails(id, {
                status: 'pending',
                paymentId,
                note: 'Pago en validación por Mercado Pago',
                source: 'mercadopago',
              });
        if (targetOrder && !targetOrder.notifiedStatuses?.includes('pending')) {
          const mailRes = await sendOrderStatusUpdateEmail(targetOrder).catch(() => null);
          if (mailRes?.ok) {
            await updateOrderDetails(id, {
              notifiedStatus: 'pending',
              source: 'mercadopago',
            }).catch(console.error);
          }
        }
        return NextResponse.json({
          success: true,
          order: targetOrder ? sanitizeReceiptOrder(targetOrder) : null,
        });
      }
    }
  }

  return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
}
