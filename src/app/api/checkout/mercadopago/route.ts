import { NextRequest, NextResponse } from 'next/server';
import { getStoreProducts } from '@/lib/products-store';
import {
  CHILE_REGIONS,
  FREE_SHIPPING_THRESHOLD,
  PICKUP_CONCEPCION_INFO,
} from '@/data/chile-regions';
import { createCheckoutPreference } from '@/lib/mercadopago';
import { normalizeShippingMode, saveOrder } from '@/lib/orders';
import { Order, CartItem, CustomerDetails, ShippingPaymentMode } from '@/types';
import { validateRUT } from '@/lib/formatters';
import { rateLimit } from '@/lib/security/rateLimit';
import { sanitizeString, sanitizeEmail, sanitizePhone } from '@/lib/security/sanitize';
import { createOrderReceiptToken } from '@/lib/security/auth';

export async function POST(req: NextRequest) {
  try {
    // 1. RATE LIMITING: Max 10 checkout attempts per minute per IP
    const limiter = rateLimit(req, 10, 60000);
    if (!limiter.success) {
      return NextResponse.json(
        { error: 'Demasiadas solicitudes. Por favor espera un momento antes de reintentar.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const rawCustomer = body.customer as CustomerDetails;
    const rawItems = body.items as {
      productId: string;
      selectedSize: string;
      selectedColorName: string;
      quantity: number;
    }[];
    const rawDiscountCode = body.discountCode as string | undefined;
    const shippingMode: ShippingPaymentMode = normalizeShippingMode(body.shippingMode);

    // 2. INPUT VALIDATION & SANITIZATION
    if (!rawItems || !Array.isArray(rawItems) || rawItems.length === 0) {
      return NextResponse.json({ error: 'Tu bolsa de compras está vacía.' }, { status: 400 });
    }

    if (rawItems.length > 25) {
      return NextResponse.json({ error: 'Límite de prendas por pedido excedido.' }, { status: 400 });
    }

    if (!rawCustomer) {
      return NextResponse.json({ error: 'Faltan los datos de la clienta.' }, { status: 400 });
    }

    let sanitizedEmail = '';
    let sanitizedPhone = '';
    try {
      sanitizedEmail = sanitizeEmail(rawCustomer.email);
      sanitizedPhone = sanitizePhone(rawCustomer.phone);
    } catch (err: any) {
      return NextResponse.json(
        { error: err.message || 'Datos de contacto inválidos.' },
        { status: 400 }
      );
    }

    const isPickupConcepcion = shippingMode === 'pickup_concepcion';
    const isDeliveryArauco = shippingMode === 'delivery_arauco';

    const customer: CustomerDetails = {
      firstName: sanitizeString(rawCustomer.firstName, 50),
      lastName: sanitizeString(rawCustomer.lastName, 50),
      email: sanitizedEmail,
      phone: sanitizedPhone,
      rut: sanitizeString(rawCustomer.rut, 20),
      address: isPickupConcepcion
        ? PICKUP_CONCEPCION_INFO.address
        : sanitizeString(rawCustomer.address, 120),
      apartment: isPickupConcepcion ? '' : sanitizeString(rawCustomer.apartment || '', 40),
      region:
        isPickupConcepcion || isDeliveryArauco
          ? 'Región del Biobío'
          : sanitizeString(rawCustomer.region, 80),
      commune: isPickupConcepcion
        ? 'Concepción'
        : isDeliveryArauco
        ? 'Arauco'
        : sanitizeString(rawCustomer.commune, 60),
      notes: sanitizeString(rawCustomer.notes || '', 200),
    };

    if (!customer.firstName || !customer.lastName || (!isPickupConcepcion && !customer.address)) {
      return NextResponse.json(
        { error: 'Por favor completa todos los campos de envío obligatorios.' },
        { status: 400 }
      );
    }

    // 3. CHILEAN RUT VERIFICATION (Modulo 11)
    if (!validateRUT(customer.rut)) {
      return NextResponse.json({ error: 'El RUT chileno ingresado no es válido.' }, { status: 400 });
    }

    // 4. SERVER-SIDE PRICE RE-CALCULATION FROM LIVE CATALOG (Anti-Tampering)
    const liveProducts = await getStoreProducts();
    const validatedCartItems: CartItem[] = [];
    let subtotal = 0;

    for (const item of rawItems) {
      const realProduct = liveProducts.find((p) => p.id === item.productId);
      if (!realProduct) {
        return NextResponse.json(
          { error: 'Una de las prendas seleccionadas ya no existe en el catálogo.' },
          { status: 404 }
        );
      }

      if (!realProduct.inStock) {
        return NextResponse.json(
          { error: `La prenda "${realProduct.name}" se encuentra agotada en este momento.` },
          { status: 400 }
        );
      }

      const safeQuantity = Math.min(10, Math.max(1, Math.floor(Number(item.quantity) || 1)));
      const color =
        realProduct.colors.find((c) => c.name === item.selectedColorName) ||
        realProduct.colors[0] || { name: 'Negro', hex: '#000000' };
      const safeSize =
        realProduct.sizes.includes(item.selectedSize)
          ? item.selectedSize
          : realProduct.sizes[0] || 'M';

      const validItem: CartItem = {
        id: `${realProduct.id}-${safeSize}-${color.name}`,
        productId: realProduct.id,
        product: realProduct,
        selectedSize: safeSize,
        selectedColor: color,
        quantity: safeQuantity,
        price: realProduct.price, // Immutable price from server DB
      };

      validatedCartItems.push(validItem);
      subtotal += validItem.price * validItem.quantity;
    }

    // 5. REGION, FREE SHIPPING (>= $69.990) & 4 OFFICIAL DELIVERY MODES
    const regionObj = CHILE_REGIONS.find(
      (r) => r.name === customer.region || r.id === customer.region
    );
    const qualifiesFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
    const shippingCost =
      shippingMode === 'por_pagar' ||
      shippingMode === 'pickup_concepcion' ||
      shippingMode === 'delivery_arauco' ||
      qualifiesFreeShipping
        ? 0
        : regionObj
        ? regionObj.baseShippingCost
        : 4300;

    // 6. PROMO CODE DISCOUNT (HACHIKO10 -> 10% OFF)
    let discount = 0;
    const cleanCoupon = sanitizeString(rawDiscountCode || '', 20).toUpperCase();
    if (cleanCoupon === 'HACHIKO10') {
      discount = Math.round(subtotal * 0.1);
    }

    const total = Math.max(0, subtotal + shippingCost - discount);

    const orderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const orderNumber = `HACH-${Math.floor(1000 + Math.random() * 9000)}`;

    const nowIso = new Date().toISOString();
    const order: Order = {
      id: orderId,
      orderNumber,
      date: nowIso,
      items: validatedCartItems,
      subtotal,
      shippingCost,
      shippingMode,
      discount,
      total,
      customer,
      status: 'pending',
      paymentMethod: 'mercadopago',
      trackingCarrier:
        shippingMode === 'pickup_concepcion'
          ? 'Retiro Espacio Huellas Concepción'
          : shippingMode === 'delivery_arauco'
          ? 'Delivery Arauco'
          : 'Blue Express',
      pickupInstructions:
        shippingMode === 'pickup_concepcion'
          ? `${PICKUP_CONCEPCION_INFO.address} · ${PICKUP_CONCEPCION_INFO.hours}`
          : undefined,
      statusHistory: [{ status: 'pending', at: nowIso }],
    };

    await saveOrder(order);

    // Canonical Base URL (avoid trusting arbitrary Host headers in production)
    const configuredSiteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
    const rawHost =
      req.headers.get('x-forwarded-host') || req.headers.get('host') || 'www.tiendahachiko.cl';
    const host = rawHost.split(',')[0].trim();
    const isLocalhost = host.includes('localhost') || host.startsWith('127.0.0.1');
    const baseUrl =
      configuredSiteUrl && !isLocalhost
        ? configuredSiteUrl
        : `${isLocalhost ? 'http' : 'https'}://${host}`;

    const receiptToken = createOrderReceiptToken(orderId);

    // Create Mercado Pago Preference
    const prefResult = await createCheckoutPreference({
      orderId,
      orderNumber,
      receiptToken,
      items: validatedCartItems,
      shippingCost,
      discount,
      customer,
      baseUrl,
    });

    order.preferenceId = prefResult.preferenceId;
    if (prefResult.isSimulated) {
      order.paymentMethod = 'simulated';
    }
    await saveOrder(order);

    return NextResponse.json({
      success: true,
      orderId,
      orderNumber,
      receiptToken,
      preferenceId: prefResult.preferenceId,
      initPoint: prefResult.initPoint,
      sandboxInitPoint: prefResult.sandboxInitPoint,
      isSimulated: prefResult.isSimulated,
    });
  } catch (error: any) {
    console.error('Security error during checkout:', error);
    return NextResponse.json(
      { error: error.message || 'Error de procesamiento seguro.' },
      { status: 500 }
    );
  }
}
