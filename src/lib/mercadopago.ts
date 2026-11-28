import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';
import { CartItem, CustomerDetails, Order } from '@/types';

// Read Mercado Pago Access Token from environment
const mpAccessToken = process.env.MERCADOPAGO_ACCESS_TOKEN || '';

// MercadoPago client instance
export const mpClient = mpAccessToken
  ? new MercadoPagoConfig({
      accessToken: mpAccessToken,
      options: { timeout: 5000 },
    })
  : null;

export interface CreatePreferenceParams {
  orderId: string;
  orderNumber: string;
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
 * Creates a Mercado Pago Checkout Preference
 * If no MP token is provided, returns a realistic simulation init point so the store can be tested right away.
 */
export async function createCheckoutPreference(params: CreatePreferenceParams): Promise<PreferenceResult> {
  const { orderId, orderNumber, items, shippingCost, discount, customer, baseUrl } = params;

  // If Mercado Pago token is not configured, return simulated sandbox checkout
  if (!mpClient || !mpAccessToken) {
    console.warn('⚠️ MERCADOPAGO_ACCESS_TOKEN not set. Running in Interactive Simulation Mode.');
    const simulatedSuccessUrl = `${baseUrl}/checkout/success?orderId=${orderId}&payment_id=SIM-${Date.now()}&status=approved`;
    return {
      isSimulated: true,
      preferenceId: `PREF-SIM-${orderNumber}`,
      initPoint: simulatedSuccessUrl,
      sandboxInitPoint: simulatedSuccessUrl,
    };
  }

  try {
    const preference = new Preference(mpClient);

    // Map cart items for Mercado Pago (prices in CLP must be integers)
    const mpItems = items.map((item) => ({
      id: item.productId,
      title: `${item.product.name} (Talla: ${item.selectedSize}, Color: ${item.selectedColor.name})`,
      unit_price: Math.round(item.price),
      quantity: item.quantity,
      currency_id: 'CLP',
      picture_url: item.product.images[0],
      description: item.product.description.slice(0, 200),
    }));

    // If there is a discount, we adjust or add shipping as a separate line item if needed
    let finalShippingCost = shippingCost;
    if (discount > 0) {
      // Mercado Pago doesn't support negative items in all accounts, so we can offset or deduct
      const discountItem = {
        id: 'coupon-discount',
        title: 'Descuento cupón promocional',
        unit_price: -Math.round(discount),
        quantity: 1,
        currency_id: 'CLP',
      };
      // We will include only positive values or adjust unit prices if negative not allowed
    }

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
          cost: Math.round(finalShippingCost),
          mode: 'not_specified',
          receiver_address: {
            street_name: customer.address,
            apartment: customer.apartment || '',
            city_name: customer.commune,
            state_name: customer.region,
          },
        },
        back_urls: {
          success: `${baseUrl}/checkout/success?orderId=${orderId}`,
          pending: `${baseUrl}/checkout/pending?orderId=${orderId}`,
          failure: `${baseUrl}/checkout/failure?orderId=${orderId}`,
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

/**
 * Validates and retrieves payment information from Mercado Pago
 */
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
