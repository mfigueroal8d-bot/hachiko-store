import { NextRequest, NextResponse } from 'next/server';
import { getOrderById, updateOrderStatus } from '@/lib/orders';
import { getPaymentInfo } from '@/lib/mercadopago';
import { verifyMercadoPagoSignature } from '@/lib/security/signature';
import { rateLimit } from '@/lib/security/rateLimit';

export async function POST(req: NextRequest) {
  try {
    // 1. RATE LIMIT WEBHOOKS: Max 60 requests per minute
    const limiter = rateLimit(req, 60, 60000);
    if (!limiter.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const { searchParams } = new URL(req.url);
    const topic = searchParams.get('topic') || searchParams.get('type');
    const id = searchParams.get('id') || searchParams.get('data.id');

    // 2. SIGNATURE CHECK IF SECRET CONFIGURED
    const webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET || '';
    if (webhookSecret) {
      const signatureHeader = req.headers.get('x-signature');
      const requestId = req.headers.get('x-request-id');
      const rawBody = await req.clone().text();

      const isValid = verifyMercadoPagoSignature(
        signatureHeader,
        requestId,
        rawBody,
        webhookSecret
      );
      if (!isValid) {
        console.warn('⚠️ Webhook signature verification failed');
        return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
      }
    }

    console.log(`🔔 Webhook Mercado Pago validado: topic=${topic}, id=${id}`);

    if (topic === 'payment' && id) {
      const paymentInfo = await getPaymentInfo(id);
      if (paymentInfo) {
        const orderId = paymentInfo.external_reference;
        const status = paymentInfo.status;

        if (orderId) {
          const existingOrder = await getOrderById(orderId);
          if (existingOrder) {
            if (status === 'approved') {
              await updateOrderStatus(orderId, 'approved', id);
            } else if (status === 'rejected' || status === 'cancelled') {
              await updateOrderStatus(orderId, 'rejected', id);
            } else if (status === 'in_process' || status === 'pending') {
              await updateOrderStatus(orderId, 'in_process', id);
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
