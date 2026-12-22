'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Search,
  Check,
  Package,
  PackageCheck,
  Truck,
  CreditCard,
  Clock,
  MapPin,
  ExternalLink,
  Copy,
  MessageCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { formatCLP } from '@/lib/formatters';
import { CarrierCheckpoint, OrderStatus, OrderStatusEvent } from '@/types';

interface TrackedOrder {
  orderNumber: string;
  date: string;
  status: OrderStatus;
  paymentId?: string;
  trackingNumber?: string;
  trackingCarrier?: string;
  trackingUrl?: string;
  pickupInstructions?: string;
  shippedAt?: string;
  deliveredAt?: string;
  lastTrackingSyncAt?: string;
  statusHistory: OrderStatusEvent[];
  carrierEvents: CarrierCheckpoint[];
  autoSyncActive?: boolean;
  customerFirstName: string;
  commune: string;
  region: string;
  subtotal: number;
  shippingCost: number;
  shippingMode?: 'prepaid' | 'por_pagar' | 'pickup_concepcion' | 'delivery_arauco';
  discount: number;
  total: number;
  items: {
    name: string;
    size: string;
    color: string;
    quantity: number;
    price: number;
  }[];
}

const STATUS_RANK: Record<OrderStatus, number> = {
  pending: 0,
  approved: 1,
  in_process: 2,
  ready_to_ship: 3,
  shipped: 4,
  out_for_delivery: 5,
  ready_for_pickup: 5,
  delivered: 6,
  rejected: -1,
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pedido recibido · Pendiente de pago',
  approved: 'Pago confirmado',
  in_process: 'En preparación',
  ready_to_ship: 'Pedido listo para envío',
  shipped: 'Enviado · En camino',
  out_for_delivery: 'En reparto hoy',
  ready_for_pickup: 'Listo para retiro',
  delivered: 'Entregado',
  rejected: 'Pago rechazado / cancelado',
};

function buildStepsForOrder(status: OrderStatus) {
  const isPickup = status === 'ready_for_pickup';
  return [
    {
      key: 'pending' as OrderStatus,
      rank: 0,
      label: 'Pedido recibido',
      description: 'Tu orden quedó registrada en nuestra tienda.',
    },
    {
      key: 'approved' as OrderStatus,
      rank: 1,
      label: 'Pago confirmado',
      description: 'Tu pago por Mercado Pago fue confirmado automáticamente.',
    },
    {
      key: 'in_process' as OrderStatus,
      rank: 2,
      label: 'En preparación',
      description: 'Estamos revisando y preparando tus prendas en nuestro taller.',
    },
    {
      key: 'ready_to_ship' as OrderStatus,
      rank: 3,
      label: 'Pedido listo para envío',
      description: 'Tu paquete ya está embalado y etiquetado, listo para despacho.',
    },
    {
      key: 'shipped' as OrderStatus,
      rank: 4,
      label: 'Enviado (Blue Express)',
      description: 'Entregado a transporte y en tránsito hacia tu destino.',
    },
    {
      key: (isPickup ? 'ready_for_pickup' : 'out_for_delivery') as OrderStatus,
      rank: 5,
      label: isPickup ? 'Listo para retiro' : 'En reparto / Listo para entrega',
      description: isPickup
        ? 'Tu pedido ya está disponible para ser retirado.'
        : 'Tu paquete salió a reparto o está llegando a tu domicilio.',
    },
    {
      key: 'delivered' as OrderStatus,
      rank: 6,
      label: 'Entregado',
      description: 'Pedido entregado exitosamente.',
    },
  ];
}

function TrackingContent() {
  const searchParams = useSearchParams();
  const t = useSiteTexts();
  const whatsapp = t.whatsappNumber || '56976689003';

  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tracked, setTracked] = useState<TrackedOrder | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [copiedTracking, setCopiedTracking] = useState(false);

  useEffect(() => {
    const ordenParam = searchParams.get('orden') || searchParams.get('orderNumber');
    if (ordenParam) {
      setOrderNumber(ordenParam.toUpperCase());
    }
  }, [searchParams]);

  const queryOrder = useCallback(
    async (
      targetOrderNum: string,
      targetEmail: string,
      opts: { silent?: boolean; forceSync?: boolean } = {}
    ) => {
      if (!opts.silent) {
        setError(null);
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      try {
        const res = await fetch('/api/orders/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderNumber: targetOrderNum.trim(),
            email: targetEmail.trim(),
            forceSync: Boolean(opts.forceSync),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.order) {
          if (!opts.silent) {
            setTracked(null);
            setError(data.error || 'No encontramos un pedido con esos datos.');
          }
          return;
        }
        setTracked(data.order);
        setLastCheckedAt(data.checkedAt || new Date().toISOString());
      } catch {
        if (!opts.silent) {
          setError('Error de conexión. Inténtalo nuevamente en unos segundos.');
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  // Automatic live refresh every 30s while viewing an active order
  useEffect(() => {
    if (!tracked || tracked.status === 'delivered' || tracked.status === 'rejected') {
      return;
    }
    if (!orderNumber.trim() || !email.trim()) return;

    const timer = setInterval(() => {
      queryOrder(orderNumber, email, { silent: true });
    }, 30000);

    return () => clearInterval(timer);
  }, [tracked, orderNumber, email, queryOrder]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !email.trim()) {
      setError('Ingresa tu número de pedido y el correo con el que compraste.');
      return;
    }
    await queryOrder(orderNumber, email, { silent: false, forceSync: true });
  };

  const handleCopyTracking = async () => {
    if (!tracked?.trackingNumber) return;
    try {
      await navigator.clipboard.writeText(tracked.trackingNumber);
      setCopiedTracking(true);
      setTimeout(() => setCopiedTracking(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const currentRank = tracked ? STATUS_RANK[tracked.status] : -1;
  const steps = tracked ? buildStepsForOrder(tracked.status) : [];
  const progressPercent =
    tracked && tracked.status !== 'rejected'
      ? Math.min(100, Math.max(8, Math.round((currentRank / 6) * 100)))
      : 0;

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-6 lg:px-8 py-14 sm:py-24">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-surface-400 hover:text-black transition mb-10"
      >
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
        <span>Volver a la tienda</span>
      </Link>

      <header className="text-center mb-12">
        <p className="text-[10px] uppercase tracking-[0.28em] text-surface-400 mb-3">
          Rastreo en vivo
        </p>
        <h1 className="text-3xl sm:text-5xl font-serif font-light text-black tracking-wide">
          Seguimiento de Pedido
        </h1>
        <p className="text-xs sm:text-sm text-surface-500 font-light mt-3 max-w-md mx-auto leading-relaxed">
          Consulta en tiempo real cada etapa de tu compra: confirmación de pago, preparación, listo para envío, despacho por Blue Express y entrega.
        </p>
      </header>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-surface-200 p-6 sm:p-8 space-y-4 mb-10"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-1.5">
              N° de Pedido *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: HACH-4821"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
              className="w-full px-4 py-3 text-base sm:text-xs font-mono uppercase bg-surface-50 border border-surface-300 text-black focus:outline-none focus:border-black transition"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-1.5">
              Correo de la compra *
            </label>
            <input
              type="email"
              required
              placeholder="tu@correo.cl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 text-base sm:text-xs bg-surface-50 border border-surface-300 text-black focus:outline-none focus:border-black transition"
            />
          </div>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3.5 bg-black hover:bg-surface-800 text-white text-[11px] uppercase tracking-[0.22em] font-medium transition flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Search className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>{isLoading ? 'Consultando pedido...' : 'Rastrear pedido'}</span>
        </button>
      </form>

      {/* Tracked Result */}
      {tracked && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white border border-surface-200 p-6 sm:p-8 space-y-6">
            {/* Order Header + Live Sync Indicator */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-surface-200">
              <div>
                <p className="text-[10px] uppercase tracking-[0.24em] text-surface-400">
                  Pedido de {tracked.customerFirstName}
                </p>
                <h2 className="text-2xl font-serif font-light text-black mt-1 font-mono">
                  {tracked.orderNumber}
                </h2>
                <p className="text-xs text-surface-500 font-light mt-1">
                  {new Date(tracked.date).toLocaleDateString('es-CL', {
                    day: '2-digit',
                    month: 'long',
                    year: 'numeric',
                  })}{' '}
                  · Destino: {tracked.commune}, {tracked.region}
                </p>
              </div>

              <div className="flex flex-col items-start sm:items-end gap-2">
                <span
                  className={`px-3.5 py-1.5 text-[10px] uppercase tracking-[0.2em] font-medium ${
                    tracked.status === 'rejected'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : tracked.status === 'pending'
                      ? 'bg-surface-100 text-black border border-surface-300'
                      : 'bg-black text-white'
                  }`}
                >
                  {STATUS_LABEL[tracked.status]}
                </span>

                <button
                  type="button"
                  onClick={() => queryOrder(orderNumber, email, { silent: true, forceSync: true })}
                  disabled={isRefreshing}
                  className="inline-flex items-center gap-1.5 text-[11px] text-surface-500 hover:text-black transition"
                >
                  <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} strokeWidth={1.5} />
                  <span>
                    {isRefreshing
                      ? 'Actualizando...'
                      : lastCheckedAt
                      ? `En vivo · ${new Date(lastCheckedAt).toLocaleTimeString('es-CL', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : 'Actualizar ahora'}
                  </span>
                </button>
              </div>
            </div>

            {/* Linear Progress Bar */}
            {tracked.status !== 'rejected' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-surface-500">
                  <span>Avance del pedido</span>
                  <span className="font-mono text-black">{progressPercent}%</span>
                </div>
                <div className="w-full h-1.5 bg-surface-100 overflow-hidden">
                  <div
                    className="h-full bg-black transition-all duration-700"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            )}

            {/* Pickup Instructions Banner if Ready for Pickup */}
            {tracked.status === 'ready_for_pickup' && (
              <div className="p-4 sm:p-5 bg-black text-white space-y-1.5">
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-white/70">
                  <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>¡Tu pedido está listo para retiro!</span>
                </div>
                <p className="text-xs font-light leading-relaxed text-white/90">
                  {tracked.pickupInstructions ||
                    `Tu paquete ya se encuentra disponible para retiro en tu sucursal o Punto ${
                      tracked.trackingCarrier || 'Blue Express'
                    }. Lleva tu cédula de identidad y el número de seguimiento.`}
                </p>
              </div>
            )}

            {/* Rejected Notice OR 7-Step Progress Timeline */}
            {tracked.status === 'rejected' ? (
              <div className="p-5 bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed">
                El pago de este pedido fue rechazado o cancelado en Mercado Pago. Si tienes dudas o realizaste un cargo, escríbenos por WhatsApp con tu número de orden <strong>{tracked.orderNumber}</strong>.
              </div>
            ) : (
              <div className="space-y-3.5">
                {steps.map((step, idx) => {
                  const completed = currentRank >= step.rank;
                  const isCurrent = currentRank === step.rank;
                  const historyMatch = [...tracked.statusHistory]
                    .reverse()
                    .find((h) => h.status === step.key);

                  return (
                    <div key={step.key} className="flex items-start gap-4">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-7 h-7 flex items-center justify-center border text-xs transition ${
                            completed
                              ? 'bg-black border-black text-white'
                              : 'bg-white border-surface-300 text-surface-400'
                          }`}
                        >
                          {completed ? (
                            <Check className="w-3.5 h-3.5" strokeWidth={2} />
                          ) : step.rank === 1 ? (
                            <CreditCard className="w-3.5 h-3.5" strokeWidth={1.5} />
                          ) : step.rank === 2 ? (
                            <Package className="w-3.5 h-3.5" strokeWidth={1.5} />
                          ) : step.rank === 3 ? (
                            <PackageCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                          ) : step.rank === 4 ? (
                            <Truck className="w-3.5 h-3.5" strokeWidth={1.5} />
                          ) : step.rank === 5 ? (
                            <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                          ) : (
                            <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                          )}
                        </div>
                        {idx < steps.length - 1 && (
                          <div
                            className={`w-px h-7 mt-1 ${
                              currentRank > step.rank ? 'bg-black' : 'bg-surface-200'
                            }`}
                          />
                        )}
                      </div>

                      <div className="pt-0.5 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <p
                              className={`text-xs uppercase tracking-[0.16em] ${
                                isCurrent
                                  ? 'text-black font-semibold'
                                  : completed
                                  ? 'text-black font-medium'
                                  : 'text-surface-400 font-light'
                              }`}
                            >
                              {step.label}
                            </p>
                            {isCurrent && (
                              <span className="text-[9px] uppercase tracking-[0.18em] px-2 py-0.5 bg-surface-100 text-black font-medium">
                                Actual
                              </span>
                            )}
                          </div>
                          {historyMatch && (
                            <span className="text-[11px] text-surface-400 font-light">
                              {new Date(historyMatch.at).toLocaleString('es-CL', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-surface-500 font-light mt-0.5">
                          {historyMatch?.note || step.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Blue Express Tracking Box */}
            {tracked.trackingNumber ? (
              <div className="bg-ivory border border-black p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-surface-500">
                      Número de seguimiento · {tracked.trackingCarrier || 'Blue Express'}
                    </p>
                    <p className="text-lg sm:text-xl font-mono font-semibold text-black tracking-wider mt-1">
                      {tracked.trackingNumber}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyTracking}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-surface-300 bg-white hover:border-black text-[11px] uppercase tracking-[0.16em] text-black transition"
                  >
                    {copiedTracking ? (
                      <>
                        <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Copiar código</span>
                      </>
                    )}
                  </button>
                </div>

                {tracked.trackingUrl && (
                  <a
                    href={tracked.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 bg-black hover:bg-surface-800 text-white text-[11px] uppercase tracking-[0.2em] transition"
                  >
                    <span>Rastrear en {tracked.trackingCarrier || 'Blue Express'}</span>
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </a>
                )}
              </div>
            ) : (
              tracked.status !== 'rejected' && (
                <div className="p-4 bg-ivory border border-surface-200 text-xs text-surface-600 font-light">
                  Tu número de seguimiento Blue Express aparecerá aquí automáticamente apenas tu pedido esté listo y despachado, y te lo enviaremos también a tu correo.
                </div>
              )
            )}

            {/* Live Carrier Checkpoints Feed (when synced with Blue Express / Tracking API) */}
            {Array.isArray(tracked.carrierEvents) && tracked.carrierEvents.length > 0 && (
              <div className="pt-4 border-t border-surface-200 space-y-3">
                <p className="text-[10px] uppercase tracking-[0.22em] text-surface-500">
                  Movimientos registrados por {tracked.trackingCarrier || 'Blue Express'}
                </p>
                <div className="space-y-2.5 border-l border-surface-300 pl-4">
                  {tracked.carrierEvents.slice(0, 10).map((ev, idx) => (
                    <div key={`${ev.at}-${idx}`} className="text-xs">
                      <p className="text-black font-medium">{ev.message}</p>
                      <p className="text-[11px] text-surface-400 font-light">
                        {new Date(ev.at).toLocaleString('es-CL', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {ev.location ? ` · ${ev.location}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Items & Totals Summary */}
            <div className="pt-4 border-t border-surface-200 space-y-3">
              <p className="text-[10px] uppercase tracking-[0.22em] text-surface-500">
                Resumen de prendas ({tracked.items.length})
              </p>
              <div className="space-y-2 text-xs font-light">
                {tracked.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between gap-4 text-surface-700">
                    <span>
                      {item.quantity}x {item.name} ({item.size}
                      {item.color ? `, ${item.color}` : ''})
                    </span>
                    <span className="font-medium text-black whitespace-nowrap">
                      {formatCLP(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-surface-100 space-y-1.5 text-xs font-light text-surface-600">
                <div className="flex justify-between">
                  <span>
                    {tracked.shippingMode === 'pickup_concepcion'
                      ? 'Retiro Espacio Huellas Concepción'
                      : tracked.shippingMode === 'delivery_arauco'
                      ? 'Delivery Arauco (fines de semana)'
                      : 'Envío Blue Express'}
                  </span>
                  <span className="text-black">
                    {tracked.shippingMode === 'por_pagar'
                      ? 'Por pagar en destino'
                      : tracked.shippingMode === 'pickup_concepcion' ||
                        tracked.shippingMode === 'delivery_arauco' ||
                        tracked.shippingCost === 0
                      ? 'Gratis'
                      : formatCLP(tracked.shippingCost)}
                  </span>
                </div>
                {tracked.discount > 0 && (
                  <div className="flex justify-between">
                    <span>Descuento</span>
                    <span className="text-black">-{formatCLP(tracked.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-surface-200 text-sm font-medium text-black">
                  <span>Total</span>
                  <span>{formatCLP(tracked.total)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Support CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 bg-ivory border border-surface-200 text-xs">
            <span className="text-surface-600 font-light">
              ¿Tienes alguna consulta sobre tu pedido <strong>{tracked.orderNumber}</strong>?
            </span>
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                `Hola Hachiko! Consulto por el estado de mi pedido ${tracked.orderNumber}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-black hover:bg-surface-800 text-white text-[11px] uppercase tracking-[0.18em] transition whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Escribir por WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SeguimientoPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-xs text-surface-400">
          Cargando seguimiento...
        </div>
      }
    >
      <TrackingContent />
    </Suspense>
  );
}
