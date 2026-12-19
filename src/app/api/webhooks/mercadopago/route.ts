import { NextRequest, NextResponse } from 'next/server';
import {
  getOrderById,
  hasOrderBeenPaid,
  updateOrderDetails,
  updateOrderStatus,
} from '@/lib/orders';
import { getPaymentInfo } from '@/lib/mercadopago';
import { verifyMercadoPagoSignature } from '@/lib/security/signature';
import { rateLimit } from '@/lib/security/rateLimit';
import {
  sendOrderConfirmationEmails,
  sendOrderStatusUpdateEmail,
} from '@/lib/mailer';

export async function POST(req: NextRequest) {
  try {
    const limiter = rateLimit(req, 60, 60000);
    if (!limiter.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const { searchParams } = new URL(req.url);
    const rawBody = await req.text().catch(() => '');
    let parsedBody: any = null;
    if (rawBody) {
      try {
        parsedBody = JSON.parse(rawBody);
      } catch {
        parsedBody = null;
      }
    }

    const rawAction = typeof parsedBody?.action === 'string' ? parsedBody.action : '';
    const topic =
      searchParams.get('topic') ||
      searchParams.get('type') ||
      (typeof parsedBody?.type === 'string' ? parsedBody.type : null) ||
      (typeof parsedBody?.topic === 'string' ? parsedBody.topic : null) ||
      (rawAction.startsWith('payment.') ? 'payment' : null);

    const queryDataId = searchParams.get('data.id') || searchParams.get('id');
    const bodyDataId =
      parsedBody?.data?.id !== undefined ? String(parsedBody.data.id) : null;
    const id = queryDataId || bodyDataId;

    const webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET || '';
    if (webhookSecret) {
      const signatureHeader = req.headers.get('x-signature');
      const requestId = req.headers.get('x-request-id');

      const isValid = verifyMercadoPagoSignature(
        signatureHeader,
        requestId,
        queryDataId || bodyDataId,
        webhookSecret
      );
      if (!isValid) {
        console.warn('Webhook signature verification failed');
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
      }
    }

    if (topic === 'payment' && id) {
      const paymentInfo = await getPaymentInfo(id);
      if (paymentInfo) {
        const orderId = paymentInfo.external_reference;
        const status = paymentInfo.status;

        if (orderId) {
          const existingOrder = await getOrderById(orderId);
          if (existingOrder) {
            if (status === 'approved') {
              const alreadyPaid = hasOrderBeenPaid(existingOrder);
              const targetOrder = alreadyPaid
                ? existingOrder
                : await updateOrderStatus(orderId, 'approved', id, 'mercadopago');

              if (targetOrder && !targetOrder.confirmationEmailSentAt) {
                const emailResults = await sendOrderConfirmationEmails(targetOrder).catch((err) => {
                  console.error('Error sending order confirmation emails (webhook):', err);
                  return null;
                });

                if (emailResults?.customerResult?.ok || emailResults?.ownerResult?.ok) {
                  await updateOrderDetails(orderId, {
                    confirmationEmailSentAt: new Date().toISOString(),
                    notifiedStatus: emailResults?.customerResult?.ok ? 'approved' : undefined,
                    source: 'mercadopago',
                  }).catch(console.error);
                } else if (emailResults) {
                  console.error('Order confirmation emails failed (webhook):', {
                    orderNumber: targetOrder.orderNumber,
                    customerError: emailResults.customerResult?.error,
                    ownerError: emailResults.ownerResult?.error,
                  });
                }
              }
            } else if (status === 'rejected' || status === 'cancelled') {
              if (!hasOrderBeenPaid(existingOrder)) {
                const updated =
                  existingOrder.status === 'rejected'
                    ? existingOrder
                    : await updateOrderStatus(orderId, 'rejected', id, 'mercadopago');
                const alreadyNotified = updated?.notifiedStatuses?.includes('rejected');
                if (updated && !alreadyNotified) {
                  const mailRes = await sendOrderStatusUpdateEmail(updated).catch((err) => {
                    console.error('Error sending rejected order email (webhook):', err);
                    return null;
                  });
                  if (mailRes?.ok) {
                    await updateOrderDetails(orderId, {
                      notifiedStatus: 'rejected',
                      source: 'mercadopago',
                    }).catch(console.error);
                  }
                }
              }
            } else if (status === 'in_process' || status === 'pending') {
              // Keep order in 'pending' (do NOT set 'in_process' which means "En preparación" after payment!)
              if (!hasOrderBeenPaid(existingOrder)) {
                const updated =
                  existingOrder.paymentId === id
                    ? existingOrder
                    : await updateOrderDetails(orderId, {
                        status: 'pending',
                        paymentId: id,
                        note: 'Pago en validación por Mercado Pago',
                        source: 'mercadopago',
                      });
                const alreadyNotified = updated?.notifiedStatuses?.includes('pending');
                if (updated && !alreadyNotified) {
                  const mailRes = await sendOrderStatusUpdateEmail(updated).catch((err) => {
                    console.error('Error sending pending order email (webhook):', err);
                    return null;
                  });
                  if (mailRes?.ok) {
                    await updateOrderDetails(orderId, {
                      notifiedStatus: 'pending',
                      source: 'mercadopago',
                    }).catch(console.error);
                  }
                }
              }
            }
          }
        }
      }
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error('Error procesando webhook Mercado Pago:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ status: 'Webhook endpoint active & secured' });
}
