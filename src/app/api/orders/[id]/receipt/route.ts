import { NextRequest, NextResponse } from 'next/server';
import { getOrderByExactId, getOrderById } from '@/lib/orders';
import { isAdminRequest, verifyOrderReceiptToken } from '@/lib/security/auth';
import { rateLimit } from '@/lib/security/rateLimit';
import { generateOrderReceiptPdf } from '@/lib/receipt-pdf';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  const { searchParams } = new URL(req.url);
  const inline = searchParams.get('inline') === '1';

  let order = null;

  if (isAdminRequest(req)) {
    order = await getOrderById(id);
  } else {
    const limiter = rateLimit(req, 20, 60000);
    if (!limiter.success) {
      return NextResponse.json({ error: 'Demasiadas solicitudes.' }, { status: 429 });
    }

    const token = searchParams.get('token');
    if (!id || !id.startsWith('order_') || !verifyOrderReceiptToken(id, token)) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    order = await getOrderByExactId(id);
  }

  if (!order) {
    return NextResponse.json({ error: 'Orden no encontrada' }, { status: 404 });
  }

  try {
    const pdfBuffer = await generateOrderReceiptPdf(order);
    const safeOrderNum = order.orderNumber.replace(/[^A-Za-z0-9_-]/g, '') || 'HACHIKO';
    const disposition = inline ? 'inline' : 'attachment';

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${disposition}; filename="Boleta-${safeOrderNum}.pdf"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('Error generating receipt PDF:', err);
    return NextResponse.json(
      { error: 'No se pudo generar el comprobante PDF.' },
      { status: 500 }
    );
  }
}
