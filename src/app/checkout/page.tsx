'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import {
  CHILE_REGIONS,
  DELIVERY_ARAUCO_INFO,
  FREE_SHIPPING_THRESHOLD,
  PICKUP_CONCEPCION_INFO,
} from '@/data/chile-regions';
import { formatCLP, formatRUT, validateRUT } from '@/lib/formatters';
import { CustomerDetails, ShippingPaymentMode } from '@/types';
import {
  Truck,
  Lock,
  ArrowLeft,
  CreditCard,
  AlertCircle,
  MapPin,
  Clock,
} from 'lucide-react';

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, discountCode, discountAmount } = useCart();

  const [formData, setFormData] = useState<CustomerDetails>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    rut: '',
    address: '',
    apartment: '',
    region: CHILE_REGIONS[0].name,
    commune: CHILE_REGIONS[0].comunas[0] || 'Concepción',
    notes: '',
  });

  const [shippingMode, setShippingMode] = useState<ShippingPaymentMode>('prepaid');
  const [rutError, setRutError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentRegion = CHILE_REGIONS.find((r) => r.name === formData.region) || CHILE_REGIONS[0];
  const comunasList = currentRegion.comunas;

  const qualifiesFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const isPickupConcepcion = shippingMode === 'pickup_concepcion';
  const isDeliveryArauco = shippingMode === 'delivery_arauco';

  const shippingCost =
    shippingMode === 'por_pagar' ||
    isPickupConcepcion ||
    isDeliveryArauco ||
    qualifiesFreeShipping
      ? 0
      : currentRegion.baseShippingCost;

  const grandTotal = Math.max(0, subtotal + shippingCost - discountAmount);

  const handleRegionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const regName = e.target.value;
    const reg = CHILE_REGIONS.find((r) => r.name === regName) || CHILE_REGIONS[0];
    setFormData((prev) => ({
      ...prev,
      region: regName,
      commune: reg.comunas[0] || '',
    }));
  };

  const handleRutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value;
    const formatted = formatRUT(rawValue);
    setFormData((prev) => ({ ...prev, rut: formatted }));

    if (formatted.length >= 8) {
      if (!validateRUT(formatted)) {
        setRutError('RUT inválido. Ejemplo: 18.234.567-8');
      } else {
        setRutError(null);
      }
    } else {
      setRutError(null);
    }
  };

  const handleSelectDeliveryMode = (mode: ShippingPaymentMode) => {
    setShippingMode(mode);
    setFormError(null);
    if (mode === 'delivery_arauco') {
      setFormData((prev) => ({
        ...prev,
        region: 'Región del Biobío',
        commune: 'Arauco',
      }));
    } else if (mode === 'pickup_concepcion') {
      setFormData((prev) => ({
        ...prev,
        region: 'Región del Biobío',
        commune: 'Concepción',
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (items.length === 0) {
      setFormError('Tu bolsa de compras está vacía.');
      return;
    }

    if (!validateRUT(formData.rut)) {
      setRutError('Por favor ingresa un RUT chileno válido (ej: 18.234.567-8)');
      return;
    }

    if (
      !formData.firstName ||
      !formData.lastName ||
      !formData.email ||
      !formData.phone ||
      (!isPickupConcepcion && !formData.address.trim())
    ) {
      setFormError('Por favor completa todos los campos obligatorios.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/checkout/mercadopago', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId,
            selectedSize: item.selectedSize,
            selectedColorName: item.selectedColor.name,
            quantity: item.quantity,
          })),
          customer: formData,
          discountCode,
          shippingMode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al procesar el pago.');
      }

      if (data.initPoint) {
        window.location.href = data.initPoint;
      } else {
        const tokenParam = data.receiptToken ? `&token=${encodeURIComponent(data.receiptToken)}` : '';
        router.push(`/checkout/success?orderId=${encodeURIComponent(data.orderId)}${tokenParam}`);
      }
    } catch (err: any) {
      console.error(err);
      setFormError(err.message || 'Error de conexión. Inténtalo nuevamente.');
      setIsSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-serif text-black mb-3">No hay productos en tu bolsa</h1>
        <p className="text-xs text-surface-500 mb-6">
          Agrega tus prendas favoritas antes de proceder al checkout.
        </p>
        <Link
          href="/#catalogo"
          className="inline-block px-6 py-3 bg-black text-white text-xs uppercase tracking-widest font-bold hover:bg-surface-800 transition"
        >
          Ir al Catálogo
        </Link>
      </div>
    );
  }

  const shippingSummaryLabel = isPickupConcepcion
    ? 'Retiro Espacio Huellas Concepción'
    : isDeliveryArauco
    ? 'Delivery Arauco (fines de semana)'
    : `Envío Blue Express (${formData.commune})`;

  const shippingSummaryValue = isPickupConcepcion || isDeliveryArauco
    ? 'Gratis'
    : shippingMode === 'por_pagar'
    ? 'Por pagar en destino'
    : shippingCost === 0
    ? 'Gratis'
    : formatCLP(shippingCost);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-surface-500 hover:text-black font-semibold transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver a la tienda</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Column: Form */}
        <div className="lg:col-span-7">
          <div className="bg-white p-6 sm:p-8 rounded-sm shadow-sm border border-surface-200">
            <div className="flex items-center justify-between pb-4 border-b border-surface-200 mb-6 gap-3">
              <div>
                <h1 className="text-2xl font-serif text-black">Finalizar Compra</h1>
                <p className="text-xs text-surface-500 mt-0.5">
                  Blue Express a todo Chile · Retiro Concepción · Delivery Arauco · Pago por Mercado Pago.
                </p>
              </div>
              <div className="flex items-center gap-1 text-xs text-black bg-surface-100 px-2.5 py-1 border border-surface-200 font-medium flex-shrink-0">
                <Lock className="w-3.5 h-3.5 text-black" />
                <span>Checkout Seguro</span>
              </div>
            </div>

            {formError && (
              <div className="mb-6 p-3 bg-red-50 text-red-700 rounded text-xs flex items-center gap-2 border border-red-200 font-medium">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 1. Contact info */}
              <div>
                <h2 className="text-xs font-bold uppercase tracking-widest text-black mb-3">
                  1. Datos de Contacto
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-surface-700 mb-1">
                      Nombre *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Daniela"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full text-xs px-3 py-2.5 bg-surface-50 border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-surface-700 mb-1">
                      Apellidos *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Durán Morales"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="w-full text-xs px-3 py-2.5 bg-surface-50 border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-surface-700 mb-1">
                      Correo Electrónico (para comprobante) *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="nombre@gmail.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full text-xs px-3 py-2.5 bg-surface-50 border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-surface-700 mb-1">
                      Teléfono / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+56 9 1234 5678"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full text-xs px-3 py-2.5 bg-surface-50 border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* RUT */}
              <div className="pt-4 border-t border-surface-100">
                <div className="max-w-sm">
                  <label className="block text-xs font-semibold text-surface-700 mb-1">
                    RUT del Comprador (Requerido para comprobante oficial) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="12.345.678-9"
                    value={formData.rut}
                    onChange={handleRutChange}
                    className={`w-full text-xs px-3 py-2.5 bg-surface-50 border rounded focus:outline-none font-mono ${
                      rutError ? 'border-red-600 bg-red-50/20' : 'border-surface-300 focus:border-black'
                    }`}
                  />
                  {rutError && <p className="text-[11px] text-red-600 font-semibold mt-1">{rutError}</p>}
                </div>
              </div>

              {/* 2. Delivery Mode Selector (4 Official Hachiko Options) */}
              <div className="pt-4 border-t border-surface-100 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-black">
                    2. Forma de Entrega
                  </h2>
                  {qualifiesFreeShipping ? (
                    <span className="text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 bg-black text-white">
                      ¡Envío gratis desbloqueado!
                    </span>
                  ) : (
                    <span className="text-[11px] text-surface-500">
                      Envío gratis desde {formatCLP(FREE_SHIPPING_THRESHOLD)} (te faltan{' '}
                      <strong className="text-black">{formatCLP(remainingForFreeShipping)}</strong>)
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option 1: Blue Express Pago Anticipado / Gratis >= 69.990 */}
                  <button
                    type="button"
                    onClick={() => handleSelectDeliveryMode('prepaid')}
                    className={`p-3.5 text-left border transition ${
                      shippingMode === 'prepaid'
                        ? 'border-black bg-surface-50 ring-1 ring-black'
                        : 'border-surface-200 bg-white hover:border-black'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-black">Blue Express · Anticipado</span>
                      <span className="text-xs font-mono font-bold text-black">
                        {qualifiesFreeShipping ? 'GRATIS' : formatCLP(currentRegion.baseShippingCost)}
                      </span>
                    </div>
                    <p className="text-[11px] text-surface-500 mt-1 leading-snug">
                      {qualifiesFreeShipping
                        ? 'Envío gratuito por compra desde $69.990 en productos.'
                        : 'Pagas junto con tu prenda la tarifa referencial Blue Express.'}
                    </p>
                  </button>

                  {/* Option 2: Blue Express Pago a Destino */}
                  <button
                    type="button"
                    onClick={() => handleSelectDeliveryMode('por_pagar')}
                    className={`p-3.5 text-left border transition ${
                      shippingMode === 'por_pagar'
                        ? 'border-black bg-surface-50 ring-1 ring-black'
                        : 'border-surface-200 bg-white hover:border-black'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-black">Blue Express · Por pagar</span>
                      <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 bg-black text-white">
                        En destino
                      </span>
                    </div>
                    <p className="text-[11px] text-surface-500 mt-1 leading-snug">
                      Pagas el valor exacto directamente a Blue Express al recibir ($0 ahora).
                    </p>
                  </button>

                  {/* Option 3: Retiro Espacio Huellas Concepción */}
                  <button
                    type="button"
                    onClick={() => handleSelectDeliveryMode('pickup_concepcion')}
                    className={`p-3.5 text-left border transition ${
                      isPickupConcepcion
                        ? 'border-black bg-surface-50 ring-1 ring-black'
                        : 'border-surface-200 bg-white hover:border-black'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-black">Retiro Espacio Huellas</span>
                      <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 bg-black text-white">
                        Gratis
                      </span>
                    </div>
                    <p className="text-[11px] text-surface-500 mt-1 leading-snug">
                      Centro de Concepción · Castellón #396, segundo piso.
                    </p>
                  </button>

                  {/* Option 4: Delivery Gratuito Arauco */}
                  <button
                    type="button"
                    onClick={() => handleSelectDeliveryMode('delivery_arauco')}
                    className={`p-3.5 text-left border transition ${
                      isDeliveryArauco
                        ? 'border-black bg-surface-50 ring-1 ring-black'
                        : 'border-surface-200 bg-white hover:border-black'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-black">Delivery Ciudad de Arauco</span>
                      <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 bg-black text-white">
                        Gratis
                      </span>
                    </div>
                    <p className="text-[11px] text-surface-500 mt-1 leading-snug">
                      Delivery gratuito en Arauco solo los fines de semana.
                    </p>
                  </button>
                </div>

                {/* Conditional Delivery Details */}
                {isPickupConcepcion ? (
                  <div className="p-4 bg-ivory border border-black space-y-2 text-xs">
                    <div className="flex items-center gap-2 font-bold text-black uppercase tracking-wider text-[11px]">
                      <MapPin className="w-4 h-4 text-red-600 flex-shrink-0" />
                      <span>{PICKUP_CONCEPCION_INFO.title}</span>
                    </div>
                    <p className="text-surface-700 leading-relaxed">
                      {PICKUP_CONCEPCION_INFO.locationNote}{' '}
                      <strong className="text-black">Dirección: {PICKUP_CONCEPCION_INFO.address}.</strong>
                    </p>
                    <p className="flex items-center gap-1.5 text-surface-700">
                      <Clock className="w-3.5 h-3.5 text-black flex-shrink-0" />
                      <span>
                        <strong className="text-black">Horario:</strong> {PICKUP_CONCEPCION_INFO.hours}
                      </span>
                    </p>
                    <p className="text-[11px] text-red-700 leading-relaxed pt-1 border-t border-surface-200">
                      {PICKUP_CONCEPCION_INFO.storagePolicy}
                    </p>
                  </div>
                ) : isDeliveryArauco ? (
                  <div className="space-y-3 p-4 bg-ivory border border-black">
                    <div className="flex items-center gap-2 font-bold text-black uppercase tracking-wider text-[11px]">
                      <Truck className="w-4 h-4 text-red-600 flex-shrink-0" />
                      <span>{DELIVERY_ARAUCO_INFO.title} · {DELIVERY_ARAUCO_INFO.schedule}</span>
                    </div>
                    <p className="text-[11px] text-surface-700">{DELIVERY_ARAUCO_INFO.note}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-surface-700 mb-1">
                          Dirección exacta en Arauco *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej: Calle Esmeralda #450, Arauco"
                          value={formData.address}
                          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                          className="w-full text-xs px-3 py-2.5 bg-white border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-surface-700 mb-1">
                          Casa / Referencia
                        </label>
                        <input
                          type="text"
                          placeholder="Ej: Casa esquina"
                          value={formData.apartment}
                          onChange={(e) => setFormData({ ...formData, apartment: e.target.value })}
                          className="w-full text-xs px-3 py-2.5 bg-white border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-surface-700 mb-1">
                        Horario o indicaciones para el fin de semana (Opcional)
                      </label>
                      <input
                        type="text"
                        placeholder="Ej: Sábado en la tarde, llamar al llegar"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        className="w-full text-xs px-3 py-2.5 bg-white border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-surface-700 mb-1">
                          Región *
                        </label>
                        <select
                          value={formData.region}
                          onChange={handleRegionChange}
                          className="w-full text-xs px-3 py-2.5 bg-surface-50 border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                        >
                          {CHILE_REGIONS.map((r) => (
                            <option key={r.id} value={r.name}>
                              {r.name} ({formatCLP(r.baseShippingCost)})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-surface-700 mb-1">
                          Comuna *
                        </label>
                        <select
                          value={formData.commune}
                          onChange={(e) => setFormData({ ...formData, commune: e.target.value })}
                          className="w-full text-xs px-3 py-2.5 bg-surface-50 border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                        >
                          {comunasList.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-surface-700 mb-1">
                          Calle y Número *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej: Av. O'Higgins 1250"
                          value={formData.address}
                          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                          className="w-full text-xs px-3 py-2.5 bg-surface-50 border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-surface-700 mb-1">
                          Depto / Casa (Opcional)
                        </label>
                        <input
                          type="text"
                          placeholder="Ej: Depto 502"
                          value={formData.apartment}
                          onChange={(e) => setFormData({ ...formData, apartment: e.target.value })}
                          className="w-full text-xs px-3 py-2.5 bg-surface-50 border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-surface-700 mb-1">
                        Indicaciones para el repartidor (Opcional)
                      </label>
                      <input
                        type="text"
                        placeholder="Ej: Dejar en conserjería si no contesto"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        className="w-full text-xs px-3 py-2.5 bg-surface-50 border border-surface-300 rounded focus:outline-none focus:border-black font-medium"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Payment Section */}
              <div className="pt-4 border-t border-surface-100">
                <h2 className="text-xs font-bold uppercase tracking-widest text-black mb-3">
                  3. Método de Pago Seguro
                </h2>
                <div className="p-4 bg-surface-50 rounded border border-black flex items-start gap-3">
                  <div className="p-2 bg-black text-white rounded">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-sm font-medium text-black">
                        Pago por Mercado Pago
                      </strong>
                      <span className="text-[10px] bg-black text-white font-medium px-2 py-0.5 uppercase tracking-wider">
                        Chile
                      </span>
                    </div>
                    <p className="text-xs text-surface-600 mt-1 leading-relaxed">
                      Paga de forma 100% segura por Mercado Pago con tus tarjetas de Débito, Crédito (hasta 6 cuotas sin interés), Redcompra o saldo Mercado Pago.
                    </p>
                  </div>
                </div>
              </div>

              {/* Submit CTA */}
              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-4 bg-black hover:bg-surface-800 text-white font-medium text-xs uppercase tracking-[0.2em] transition flex items-center justify-center gap-2 disabled:opacity-50 duration-200"
                >
                  {isSubmitting ? (
                    <span>Conectando de forma segura...</span>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 text-white" />
                      <span>Pagar {formatCLP(grandTotal)} con Mercado Pago</span>
                    </>
                  )}
                </button>
                <p className="text-center text-[11px] text-surface-400 mt-2">
                  🔒 Cifrado SSL 256-bit y protección anti-fraude activa.
                </p>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Summary */}
        <div className="lg:col-span-5">
          <div className="bg-white p-6 sm:p-8 rounded-sm shadow-sm border border-surface-200 sticky top-28">
            <h2 className="text-sm font-bold uppercase tracking-widest text-black mb-4 pb-3 border-b border-surface-200">
              Resumen del Pedido ({items.length})
            </h2>

            <div className="divide-y divide-surface-100 max-h-72 overflow-y-auto mb-4">
              {items.map((item) => (
                <div key={item.id} className="py-3 flex items-center gap-3">
                  <div className="relative w-14 h-18 bg-surface-100 rounded-sm overflow-hidden flex-shrink-0">
                    <Image
                      src={item.product.images[0]}
                      alt={item.product.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xs font-bold text-black truncate uppercase">
                      {item.product.name}
                    </h3>
                    <p className="text-[11px] text-surface-500">
                      Talla: {item.selectedSize} • {item.selectedColor.name}
                    </p>
                    <p className="text-[11px] text-surface-400">Cant: {item.quantity}</p>
                  </div>
                  <div className="text-xs font-bold text-black">
                    {formatCLP(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-4 border-t border-surface-200 text-xs text-surface-600">
              <div className="flex justify-between">
                <span>Subtotal prendas:</span>
                <span className="font-semibold text-black">{formatCLP(subtotal)}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between text-black font-medium">
                  <span>Descuento ({discountCode}):</span>
                  <span>−{formatCLP(discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between items-center gap-2">
                <span className="flex items-center gap-1 min-w-0">
                  <Truck className="w-3.5 h-3.5 text-surface-400 flex-shrink-0" />
                  <span className="truncate">{shippingSummaryLabel}:</span>
                </span>
                <span className="font-semibold text-black whitespace-nowrap">
                  {shippingSummaryValue}
                </span>
              </div>

              <div className="pt-3 border-t border-surface-200 flex justify-between text-base font-bold text-black">
                <span>Total a Pagar:</span>
                <span className="text-lg text-black">{formatCLP(grandTotal)}</span>
              </div>

              <p className="text-[11px] text-surface-500 pt-1">
                Hasta 6 cuotas de {formatCLP(Math.round(grandTotal / 6))} sin interés.
              </p>
            </div>

            <div className="mt-6 p-4 bg-ivory border border-surface-200 text-xs text-surface-600 space-y-1.5">
              <div className="flex items-center gap-1.5 text-black font-semibold">
                <Truck className="w-4 h-4 text-black" strokeWidth={1.5} />
                <span>Tiempos y modalidades de entrega</span>
              </div>
              <p className="text-[11px] pl-5">
                • <strong className="font-semibold text-black">Confección y preparación:</strong> 1 a 3 días hábiles (mismo día si está en stock).
              </p>
              <p className="text-[11px] pl-5">
                • <strong className="font-semibold text-black">Envío gratis:</strong> por compras desde {formatCLP(FREE_SHIPPING_THRESHOLD)} en productos.
              </p>
              <p className="text-[11px] pl-5">
                • <strong className="font-semibold text-black">Retiro gratis:</strong> Espacio Huellas Concepción (Castellón #396, 2° piso).
              </p>
              <p className="text-[11px] pl-5">
                • <strong className="font-semibold text-black">Delivery gratis Arauco:</strong> solo los fines de semana.
              </p>
              <p className="text-[11px] pl-5 pt-1">
                Al finalizar aceptas nuestras{' '}
                <Link href="/cambios-y-devoluciones" className="underline hover:text-black font-semibold text-black">
                  Políticas de Cambios y Devoluciones
                </Link>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
