import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';
import { CartItem, CustomerDetails } from '@/types';

const mpAccessToken = process.env.MERCADOPAGO_ACCESS_TOKEN || '';

export function isMercadoPagoConfigured(): boolean {
  return Boolean(mpAccessToken);
}

export const mpClient = mpAccessToken
  ? new MercadoPagoConfig({
      accessToken: mpAccessToken,
      options: { timeout: 5000 },
    })
  : null;

export interface CreatePreferenceParams {
  orderId: string;
  orderNumber: string;
  receiptToken: string;
  items: CartItem[];
  shippingCost: number;
  discount: number;
  customer: CustomerDetails;
  baseUrl: string;
}

export interface PreferenceResult {
  isSimulated: boolean;
  preferenceId: string;
  initPoint: string;
  sandboxInitPoint: string;
}

/**
 * Creates a Mercado Pago Checkout Preference in CLP.
 * Applies promo code discount proportionally to items so the exact total matches.
 * If no MP token is set, returns an interactive simulation URL for testing.
 */
export async function createCheckoutPreference(
  params: CreatePreferenceParams
): Promise<PreferenceResult> {
  const { orderId, orderNumber, receiptToken, items, shippingCost, discount, customer, baseUrl } = params;

  if (!mpClient || !mpAccessToken) {
    console.warn('⚠️ MERCADOPAGO_ACCESS_TOKEN not set. Running in Interactive Simulation Mode.');
    const simulatedSuccessUrl = `${baseUrl}/checkout/success?orderId=${orderId}&token=${encodeURIComponent(receiptToken)}&payment_id=SIM-${Date.now()}&status=approved`;
    return {
      isSimulated: true,
      preferenceId: `PREF-SIM-${orderNumber}`,
      initPoint: simulatedSuccessUrl,
      sandboxInitPoint: simulatedSuccessUrl,
    };
  }

  try {
    const preference = new Preference(mpClient);

    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const discountRatio =
      discount > 0 && subtotal > 0 ? Math.max(0, (subtotal - discount) / subtotal) : 1;

    const mpItems = items.map((item) => {
      const discountedUnit = Math.max(1, Math.round(item.price * discountRatio));
      const pictureUrl = item.product.images[0]?.startsWith('http')
        ? item.product.images[0]
        : item.product.images[0]
        ? `${baseUrl}${item.product.images[0]}`
        : undefined;

      return {
        id: item.productId,
        title: `${item.product.name} (Talla: ${item.selectedSize}, Color: ${item.selectedColor.name})`,
        unit_price: discountedUnit,
        quantity: item.quantity,
        currency_id: 'CLP',
        picture_url: pictureUrl,
        description: (item.product.description || item.product.name).slice(0, 200),
      };
    });

    const cleanRut = customer.rut.replace(/[^0-9kK]/g, '').toUpperCase();

    const response = await preference.create({
      body: {
        external_reference: orderId,
        items: mpItems,
        payer: {
          name: customer.firstName,
          surname: customer.lastName,
          email: customer.email,
          phone: {
            number: customer.phone,
          },
          identification: {
            type: 'RUT',
            number: cleanRut,
          },
          address: {
            street_name: customer.address,
            zip_code: customer.commune,
          },
        },
        shipments: {
          cost: Math.round(shippingCost),
          mode: 'not_specified',
          receiver_address: {
            street_name: customer.address,
            apartment: customer.apartment || '',
            city_name: customer.commune,
            state_name: customer.region,
          },
        },
        back_urls: {
          success: `${baseUrl}/checkout/success?orderId=${orderId}&token=${encodeURIComponent(receiptToken)}`,
          pending: `${baseUrl}/checkout/pending?orderId=${orderId}&orderNumber=${encodeURIComponent(orderNumber)}&token=${encodeURIComponent(receiptToken)}`,
          failure: `${baseUrl}/checkout/failure?orderId=${orderId}&orderNumber=${encodeURIComponent(orderNumber)}&token=${encodeURIComponent(receiptToken)}`,
        },
        auto_return: 'approved',
        notification_url: `${baseUrl}/api/webhooks/mercadopago`,
        statement_descriptor: 'HACHIKO TIENDA',
      },
    });

    return {
      isSimulated: false,
      preferenceId: response.id || '',
      initPoint: response.init_point || '',
      sandboxInitPoint: response.sandbox_init_point || response.init_point || '',
    };
  } catch (error) {
    console.error('Error creating Mercado Pago preference:', error);
    throw error;
  }
}

export async function getPaymentInfo(paymentId: string) {
  if (!mpClient) return null;
  try {
    const payment = new Payment(mpClient);
    return await payment.get({ id: paymentId });
  } catch (error) {
    console.error('Error fetching Mercado Pago payment info:', error);
    return null;
  }
}
