'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import { useSiteTexts } from '@/context/SiteTextsContext';
import { formatCLP, getInstallments } from '@/lib/formatters';
import { compressImageForUpload } from '@/lib/client-image';
import { Review, ReviewFit } from '@/types';
import {
  X,
  Ruler,
  ShoppingBag,
  Star,
  Camera,
  CheckCircle2,
  ThumbsUp,
  PenLine,
} from 'lucide-react';

interface ProductReviewStats {
  average: number;
  total: number;
  withPhotosCount: number;
  verifiedCount: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  fitSummary: {
    small: number;
    true_to_size: number;
    large: number;
    total: number;
  };
}

const FIT_LABELS: Record<ReviewFit, string> = {
  small: 'Queda pequeño',
  true_to_size: 'Talla exacta',
  large: 'Queda holgado',
};

export function ProductQuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addItem } = useCart();
  const t = useSiteTexts();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<{ name: string; hex: string } | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'desc' | 'cuidados' | 'envios' | 'resenas'>('desc');

  // Product Reviews state (Shein-style)
  const [productReviews, setProductReviews] = useState<Review[]>([]);
  const [reviewStats, setReviewStats] = useState<ProductReviewStats | null>(null);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'photos' | 'verified'>('all');
  const [isReviewFormOpen, setIsReviewFormOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [votedIds, setVotedIds] = useState<string[]>([]);

  // Review Form fields
  const [revAuthor, setRevAuthor] = useState('');
  const [revInstagram, setRevInstagram] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revFit, setRevFit] = useState<ReviewFit>('true_to_size');
  const [revSize, setRevSize] = useState('');
  const [revOrderNumber, setRevOrderNumber] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revPhotoUrl, setRevPhotoUrl] = useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [revFeedback, setRevFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const fetchProductReviews = useCallback((prodId: string, prodName: string) => {
    setIsLoadingReviews(true);
    fetch(
      `/api/reviews?productId=${encodeURIComponent(prodId)}&productName=${encodeURIComponent(prodName)}`,
      { cache: 'no-store' }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setProductReviews(Array.isArray(data.reviews) ? data.reviews : []);
          setReviewStats(data.stats || null);
        }
      })
      .catch(console.error)
      .finally(() => setIsLoadingReviews(false));
  }, []);

  useEffect(() => {
    if (!quickViewProduct) return;
    setSelectedImageIndex(0);
    setSelectedSize('');
    setSelectedColor(null);
    setQuantity(1);
    setActiveTab('desc');
    setReviewFilter('all');
    setIsReviewFormOpen(false);
    setRevFeedback(null);
    setRevSize(quickViewProduct.sizes[0] || '');
    fetchProductReviews(quickViewProduct.id, quickViewProduct.name);
    try {
      const savedVotes = JSON.parse(localStorage.getItem('hachiko_helpful_votes') || '[]');
      if (Array.isArray(savedVotes)) setVotedIds(savedVotes);
    } catch {
      // ignore
    }
  }, [quickViewProduct, fetchProductReviews]);

  if (!quickViewProduct) return null;

  const product = quickViewProduct;
  const currentSize = selectedSize || product.sizes[0] || 'M';
  const currentColor = selectedColor || product.colors[0] || { name: 'Negro', hex: '#111111' };
  const installments = getInstallments(product.price, 3);
  const liveCount = reviewStats?.total ?? product.reviewsCount ?? 0;
  const liveRating = reviewStats?.average || product.rating || 0;

  const handleAddToCart = () => {
    addItem(product, currentSize, currentColor, quantity);
    setQuickViewProduct(null);
  };

  const handleUploadReviewPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPhoto(true);
    setRevFeedback(null);
    try {
      const prepared = await compressImageForUpload(file, 1400, 1.8);
      const fd = new FormData();
      fd.append('file', prepared);
      const res = await fetch('/api/reviews/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setRevPhotoUrl(data.url);
      } else {
        setRevFeedback({ text: data.error || 'No se pudo subir la foto.', isError: true });
      }
    } catch {
      setRevFeedback({ text: 'Error de conexión al subir la foto.', isError: true });
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevFeedback(null);
    setIsSubmittingReview(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: revAuthor,
          instagramHandle: revInstagram,
          productId: product.id,
          productName: product.name,
          rating: revRating,
          fit: revFit,
          sizePurchased: revSize || currentSize,
          colorPurchased: currentColor.name,
          orderNumber: revOrderNumber.trim(),
          photoUrl: revPhotoUrl || undefined,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRevFeedback({ text: data.error || 'No se pudo publicar tu reseña.', isError: true });
        return;
      }

      setRevAuthor('');
      setRevInstagram('');
      setRevRating(5);
      setRevFit('true_to_size');
      setRevOrderNumber('');
      setRevComment('');
      setRevPhotoUrl('');
      setRevFeedback({
        text: data.review?.verified
          ? '¡Gracias! Tu reseña fue publicada con insignia de Compra Verificada.'
          : '¡Gracias! Tu reseña ya está publicada en esta prenda.',
      });
      fetchProductReviews(product.id, product.name);
      setTimeout(() => {
        setIsReviewFormOpen(false);
        setRevFeedback(null);
      }, 2000);
    } catch {
      setRevFeedback({ text: 'Error de conexión al publicar tu reseña.', isError: true });
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleHelpfulVote = async (reviewId: string) => {
    if (votedIds.includes(reviewId)) return;
    try {
      const res = await fetch('/api/reviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reviewId }),
      });
      const data = await res.json();
      if (res.ok) {
        setProductReviews((prev) =>
          prev.map((r) =>
            r.id === reviewId ? { ...r, helpfulCount: data.helpfulCount ?? (r.helpfulCount || 0) + 1 } : r
          )
        );
        const nextVotes = [...votedIds, reviewId];
        setVotedIds(nextVotes);
        try {
          localStorage.setItem('hachiko_helpful_votes', JSON.stringify(nextVotes));
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
  };

  const filteredReviews = productReviews.filter((r) => {
    if (reviewFilter === 'photos') return Boolean(r.photoUrl);
    if (reviewFilter === 'verified') return Boolean(r.verified);
    return true;
  });

  const photoReviews = productReviews.filter((r) => Boolean(r.photoUrl));

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] transition-opacity"
        onClick={() => setQuickViewProduct(null)}
      />

      <div className="min-h-full flex items-center justify-center p-2.5 sm:p-6">
        <div className="relative bg-white w-full max-w-4xl max-h-[92dvh] overflow-y-auto md:overflow-hidden text-left shadow-2xl border border-surface-200 my-4 sm:my-6 animate-fade-in">
          <button
            onClick={() => setQuickViewProduct(null)}
            className="absolute top-4 right-4 z-20 p-2 bg-white/90 hover:bg-surface-100 text-black transition"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2">
            {/* Gallery */}
            <div className="bg-surface-50 p-4 sm:p-6 flex flex-col justify-between">
              <div className="relative aspect-[4/5] sm:aspect-[3/4] w-full overflow-hidden bg-surface-100">
                <Image
                  src={product.images[selectedImageIndex] || product.images[0] || '/logo-black.png'}
                  alt={product.name}
                  fill
                  className="object-cover object-center"
                />
              </div>

              {product.images.length > 1 && (
                <div className="flex gap-2 mt-3 overflow-x-auto">
                  {product.images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`relative w-14 h-18 aspect-[3/4] overflow-hidden flex-shrink-0 transition border ${
                        selectedImageIndex === idx
                          ? 'border-black opacity-100'
                          : 'border-transparent opacity-55 hover:opacity-100'
                      }`}
                    >
                      <Image src={img} alt="Vista" fill className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Details & Shein-Style Reviews */}
            <div className="p-5 sm:p-8 flex flex-col justify-between md:overflow-y-auto md:max-h-[85vh]">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-surface-500 mb-2">
                  <span>{product.categoryLabel || 'Hachiko'}</span>
                  {liveCount > 0 && liveRating > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('resenas')}
                      className="inline-flex items-center gap-1 text-black hover:underline normal-case tracking-normal text-xs font-medium"
                    >
                      <span>·</span>
                      <Star className="w-3 h-3 fill-black text-black" strokeWidth={1.5} />
                      <span>{liveRating.toFixed(1)}</span>
                      <span className="text-surface-500 font-light">({liveCount} reseñas)</span>
                    </button>
                  )}
                </div>

                <h2 className="text-2xl sm:text-3xl font-serif font-light text-black mb-2">
                  {product.name}
                </h2>

                <div className="flex items-baseline gap-3 mb-4">
                  <span className="text-xl font-medium text-black">{formatCLP(product.price)}</span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-xs text-surface-400 line-through">
                      {formatCLP(product.originalPrice)}
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-surface-500 pb-5 mb-5 border-b border-surface-200 font-light">
                  Hasta 3 cuotas sin interés de{' '}
                  <strong className="text-black font-medium">{formatCLP(installments.amount)}</strong> vía Mercado Pago.
                </p>

                {/* Color */}
                <div className="mb-5">
                  <label className="text-[10px] uppercase tracking-[0.2em] text-surface-500 block mb-2.5">
                    Color: <span className="text-black">{currentColor.name}</span>
                  </label>
                  <div className="flex items-center gap-2.5">
                    {product.colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c)}
                        className={`w-6 h-6 rounded-full border border-surface-300 transition ${
                          currentColor.name === c.name ? 'ring-1 ring-black ring-offset-2' : ''
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>

                {/* Size */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2.5">
                    <label className="text-[10px] uppercase tracking-[0.2em] text-surface-500">
                      Talla: <span className="text-black">{currentSize}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsSizeGuideOpen(true)}
                      className="text-[11px] text-surface-500 hover:text-black flex items-center gap-1 underline underline-offset-4 transition"
                    >
                      <Ruler className="w-3 h-3" strokeWidth={1.5} />
                      <span>Guía de tallas</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`min-w-[42px] h-10 px-3 text-xs border transition ${
                          currentSize === s
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-black border-surface-300 hover:border-black'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quantity & Add */}
                <div className="flex items-center gap-3 mb-7">
                  <div className="flex items-center border border-surface-300 h-11">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-9 h-full text-sm text-surface-600 hover:text-black flex items-center justify-center"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-xs font-medium text-black">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      className="w-9 h-full text-sm text-surface-600 hover:text-black flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!product.inStock}
                    onClick={handleAddToCart}
                    className="flex-1 bg-black text-white h-11 px-6 text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-surface-800 transition flex items-center justify-center gap-2 disabled:opacity-40"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>{product.inStock ? 'Agregar a la bolsa' : 'Agotado'}</span>
                  </button>
                </div>

                {/* Tabs including Per-Product Reviews */}
                <div className="pt-4 border-t border-surface-200">
                  <div className="flex flex-wrap gap-4 sm:gap-5 text-[10px] uppercase tracking-[0.18em] mb-4 border-b border-surface-100">
                    {(
                      [
                        ['desc', 'Descripción'],
                        ['resenas', `Reseñas (${liveCount})`],
                        ['cuidados', 'Cuidados'],
                        ['envios', 'Envíos'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setActiveTab(key)}
                        className={`pb-2 border-b transition ${
                          activeTab === key
                            ? 'text-black border-black font-medium'
                            : 'text-surface-400 border-transparent hover:text-black'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="text-xs text-surface-600 leading-relaxed font-light min-h-[80px]">
                    {activeTab === 'desc' && (
                      <div>
                        {product.description && <p className="mb-2">{product.description}</p>}
                        {product.details.length > 0 && (
                          <ul className="list-disc pl-4 space-y-1">
                            {product.details.map((d, i) => (
                              <li key={i}>{d}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}

                    {activeTab === 'cuidados' && (
                      <ul className="list-disc pl-4 space-y-1">
                        {product.careInstructions.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    )}

                    {activeTab === 'envios' && (
                      <div className="space-y-1.5">
                        <p>
                          <strong>Confección y preparación:</strong> 1 a 3 días hábiles (mismo día si está en stock).
                        </p>
                        <p>
                          <strong>Blue Express:</strong> Biobío $3.100 · Santiago y zona centro $4.300 · Zonas extremas $5.200 · <strong>Envío gratis desde $69.990</strong> o Pago a destino.
                        </p>
                        <p>
                          <strong>Retiro gratis:</strong> Espacio Huellas Concepción (Castellón #396, 2° piso) · <strong>Delivery gratis Arauco</strong> (fines de semana).
                        </p>
                        <p>Pago seguro con Mercado Pago.</p>
                      </div>
                    )}

                    {/* SHEIN-STYLE PER-PRODUCT REVIEWS TAB */}
                    {activeTab === 'resenas' && (
                      <div className="space-y-4">
                        {/* Rating Summary + Distribution + Fit Meter */}
                        {reviewStats && reviewStats.total > 0 && (
                          <div className="bg-ivory border border-surface-200 p-4 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                              <div className="sm:col-span-4 text-center sm:border-r border-surface-200 sm:pr-3">
                                <p className="text-3xl font-serif font-light text-black leading-none">
                                  {reviewStats.average.toFixed(1)}
                                </p>
                                <div className="flex items-center justify-center gap-0.5 my-1.5">
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <Star
                                      key={n}
                                      className={`w-3 h-3 ${
                                        n <= Math.round(reviewStats.average)
                                          ? 'fill-black text-black'
                                          : 'text-surface-300'
                                      }`}
                                      strokeWidth={1.5}
                                    />
                                  ))}
                                </div>
                                <p className="text-[10px] uppercase tracking-[0.16em] text-surface-500">
                                  {reviewStats.total} {reviewStats.total === 1 ? 'reseña' : 'reseñas'}
                                </p>
                              </div>

                              {/* 5★ → 1★ Distribution Bars */}
                              <div className="sm:col-span-8 space-y-1">
                                {([5, 4, 3, 2, 1] as const).map((star) => {
                                  const count = reviewStats.distribution[star] || 0;
                                  const pct = reviewStats.total
                                    ? Math.round((count / reviewStats.total) * 100)
                                    : 0;
                                  return (
                                    <div key={star} className="flex items-center gap-2 text-[10px]">
                                      <span className="w-6 text-black font-medium">{star}★</span>
                                      <div className="flex-1 h-1.5 bg-surface-200 overflow-hidden">
                                        <div
                                          className="h-full bg-black transition-all"
                                          style={{ width: `${pct}%` }}
                                        />
                                      </div>
                                      <span className="w-7 text-right text-surface-500 font-mono">
                                        {pct}%
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Shein-style Calce / Fit Meter */}
                            {reviewStats.fitSummary.total > 0 && (
                              <div className="pt-3 border-t border-surface-200 space-y-2">
                                <p className="text-[10px] uppercase tracking-[0.18em] text-surface-500">
                                  Calce según clientas
                                </p>
                                <div className="grid grid-cols-3 gap-2 text-[10px]">
                                  {(
                                    [
                                      ['small', 'Pequeño'],
                                      ['true_to_size', 'Talla exacta'],
                                      ['large', 'Holgado'],
                                    ] as const
                                  ).map(([fitKey, label]) => {
                                    const pct = Math.round(
                                      (reviewStats.fitSummary[fitKey] / reviewStats.fitSummary.total) * 100
                                    );
                                    return (
                                      <div key={fitKey} className="space-y-1">
                                        <div className="flex justify-between text-black">
                                          <span>{label}</span>
                                          <span className="font-mono">{pct}%</span>
                                        </div>
                                        <div className="h-1 bg-surface-200 overflow-hidden">
                                          <div
                                            className={`h-full ${
                                              fitKey === 'true_to_size' ? 'bg-black' : 'bg-surface-500'
                                            }`}
                                            style={{ width: `${pct}%` }}
                                          />
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {/* Customer Photo Strip */}
                            {photoReviews.length > 0 && (
                              <div className="pt-3 border-t border-surface-200">
                                <p className="text-[10px] uppercase tracking-[0.18em] text-surface-500 mb-2">
                                  Fotos reales ({photoReviews.length})
                                </p>
                                <div className="flex gap-2 overflow-x-auto pb-1">
                                  {photoReviews.slice(0, 8).map((pr) => (
                                    <button
                                      key={pr.id}
                                      type="button"
                                      onClick={() => setLightboxPhoto(pr.photoUrl || null)}
                                      className="relative w-14 h-16 flex-shrink-0 border border-surface-200 hover:border-black overflow-hidden bg-white transition"
                                    >
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={pr.photoUrl}
                                        alt={`Foto de ${pr.author}`}
                                        className="w-full h-full object-cover"
                                      />
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Filter Pills & Write Review CTA */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap gap-1.5">
                            {(
                              [
                                ['all', `Todas (${productReviews.length})`],
                                ['photos', `Con foto (${photoReviews.length})`],
                                [
                                  'verified',
                                  `Verificadas (${productReviews.filter((r) => r.verified).length})`,
                                ],
                              ] as const
                            ).map(([key, label]) => (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setReviewFilter(key)}
                                className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] border transition ${
                                  reviewFilter === key
                                    ? 'bg-black text-white border-black'
                                    : 'bg-white text-surface-600 border-surface-300 hover:border-black'
                                }`}
                              >
                                {label}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => setIsReviewFormOpen((v) => !v)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black hover:bg-red-600 text-white text-[10px] uppercase tracking-[0.16em] font-medium transition"
                          >
                            <PenLine className="w-3 h-3" strokeWidth={1.5} />
                            <span>{isReviewFormOpen ? 'Cerrar' : 'Escribir reseña'}</span>
                          </button>
                        </div>

                        {/* Inline Per-Product Review Form */}
                        {isReviewFormOpen && (
                          <form
                            onSubmit={handleSubmitReview}
                            className="bg-ivory border border-surface-200 p-4 space-y-3 animate-fade-in"
                          >
                            <p className="text-[10px] uppercase tracking-[0.18em] text-black font-medium">
                              Tu reseña sobre {product.name}
                            </p>

                            {/* Stars + Fit */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <label className="block text-[10px] uppercase tracking-[0.16em] text-surface-500 mb-1">
                                  Calificación *
                                </label>
                                <div className="flex items-center gap-1">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <button
                                      key={s}
                                      type="button"
                                      onClick={() => setRevRating(s)}
                                      className="p-0.5"
                                    >
                                      <Star
                                        className={`w-4 h-4 ${
                                          s <= revRating
                                            ? 'fill-black text-black'
                                            : 'text-surface-300'
                                        }`}
                                        strokeWidth={1.5}
                                      />
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] uppercase tracking-[0.16em] text-surface-500 mb-1">
                                  ¿Cómo te quedó el calce?
                                </label>
                                <div className="grid grid-cols-3 gap-1">
                                  {(
                                    [
                                      ['small', 'Pequeño'],
                                      ['true_to_size', 'Exacta'],
                                      ['large', 'Holgado'],
                                    ] as const
                                  ).map(([val, lbl]) => (
                                    <button
                                      key={val}
                                      type="button"
                                      onClick={() => setRevFit(val)}
                                      className={`py-1 text-[10px] border transition ${
                                        revFit === val
                                          ? 'bg-black text-white border-black'
                                          : 'bg-white text-black border-surface-300'
                                      }`}
                                    >
                                      {lbl}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Name & Size */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input
                                type="text"
                                required
                                placeholder="Tu nombre *"
                                value={revAuthor}
                                onChange={(e) => setRevAuthor(e.target.value)}
                                className="sm:col-span-2 px-3 py-2 text-xs bg-white border border-surface-300 focus:outline-none focus:border-black"
                              />
                              <select
                                value={revSize}
                                onChange={(e) => setRevSize(e.target.value)}
                                className="px-2.5 py-2 text-xs bg-white border border-surface-300 focus:outline-none focus:border-black"
                              >
                                {product.sizes.map((sz) => (
                                  <option key={sz} value={sz}>
                                    Talla {sz}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Optional Order # (for Verified Purchase) + Instagram */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="N° Pedido (opc. ej: HACH-4170)"
                                value={revOrderNumber}
                                onChange={(e) => setRevOrderNumber(e.target.value.toUpperCase())}
                                className="px-3 py-2 text-xs font-mono bg-white border border-surface-300 focus:outline-none focus:border-black"
                              />
                              <input
                                type="text"
                                placeholder="Instagram (opc. @usuario)"
                                value={revInstagram}
                                onChange={(e) => setRevInstagram(e.target.value)}
                                className="px-3 py-2 text-xs bg-white border border-surface-300 focus:outline-none focus:border-black"
                              />
                            </div>

                            {/* Comment */}
                            <textarea
                              required
                              rows={2}
                              placeholder="Cuéntanos sobre la tela, el calce y cómo te quedó..."
                              value={revComment}
                              onChange={(e) => setRevComment(e.target.value)}
                              className="w-full px-3 py-2 text-xs bg-white border border-surface-300 focus:outline-none focus:border-black resize-none"
                            />

                            {/* Customer Photo Upload */}
                            <div className="flex flex-wrap items-center gap-3">
                              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-surface-300 hover:border-black text-[10px] uppercase tracking-[0.14em] text-black cursor-pointer transition">
                                <Camera className="w-3.5 h-3.5" strokeWidth={1.5} />
                                <span>
                                  {isUploadingPhoto
                                    ? 'Subiendo foto...'
                                    : revPhotoUrl
                                    ? 'Cambiar foto'
                                    : 'Agregar foto real (opcional)'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  className="hidden"
                                  onChange={handleUploadReviewPhoto}
                                />
                              </label>
                              {revPhotoUrl && (
                                <div className="relative w-10 h-12 border border-black overflow-hidden">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={revPhotoUrl}
                                    alt="Vista previa"
                                    className="w-full h-full object-cover"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setRevPhotoUrl('')}
                                    className="absolute top-0 right-0 bg-black text-white p-0.5"
                                  >
                                    <X className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              )}
                            </div>

                            {revFeedback && (
                              <p
                                className={`text-[11px] font-medium ${
                                  revFeedback.isError ? 'text-red-700' : 'text-black'
                                }`}
                              >
                                {revFeedback.text}
                              </p>
                            )}

                            <button
                              type="submit"
                              disabled={isSubmittingReview || isUploadingPhoto}
                              className="w-full py-2.5 bg-black hover:bg-surface-800 text-white text-[10px] uppercase tracking-[0.2em] font-medium transition disabled:opacity-50"
                            >
                              {isSubmittingReview ? 'Publicando...' : 'Publicar reseña'}
                            </button>
                          </form>
                        )}

                        {/* Reviews List */}
                        {isLoadingReviews ? (
                          <div className="py-6 text-center text-[11px] text-surface-400">
                            Cargando reseñas...
                          </div>
                        ) : filteredReviews.length === 0 ? (
                          <div className="py-6 px-4 text-center bg-ivory/60 border border-surface-200 text-[11px] text-surface-500">
                            {productReviews.length === 0
                              ? 'Sé la primera en calificar esta prenda y contar cómo te quedó el calce.'
                              : 'No hay reseñas con este filtro todavía.'}
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {filteredReviews.map((rev) => {
                              const alreadyVoted = votedIds.includes(rev.id);
                              return (
                                <article
                                  key={rev.id}
                                  className="border border-surface-200 bg-white p-3.5 space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <div className="flex items-center gap-0.5">
                                        {[1, 2, 3, 4, 5].map((n) => (
                                          <Star
                                            key={n}
                                            className={`w-3 h-3 ${
                                              n <= rev.rating
                                                ? 'fill-black text-black'
                                                : 'text-surface-200'
                                            }`}
                                            strokeWidth={1.5}
                                          />
                                        ))}
                                      </div>
                                      <span className="font-medium text-black text-xs">
                                        {rev.author}
                                      </span>
                                      {rev.verified && (
                                        <span className="inline-flex items-center gap-0.5 text-[9px] uppercase tracking-[0.14em] bg-black text-white px-1.5 py-0.5 font-medium">
                                          <CheckCircle2 className="w-2.5 h-2.5 text-red-400" />
                                          <span>Verificada</span>
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[10px] text-surface-400">{rev.date}</span>
                                  </div>

                                  {(rev.sizePurchased || rev.fit) && (
                                    <div className="flex flex-wrap gap-1.5 text-[10px] text-surface-500">
                                      {rev.sizePurchased && (
                                        <span className="px-2 py-0.5 bg-surface-50 border border-surface-200 text-black">
                                          Talla: {rev.sizePurchased}
                                        </span>
                                      )}
                                      {rev.fit && (
                                        <span className="px-2 py-0.5 bg-surface-50 border border-surface-200 text-black">
                                          Calce: {FIT_LABELS[rev.fit]}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  <p className="text-xs text-surface-700 leading-relaxed">
                                    {rev.comment}
                                  </p>

                                  {rev.photoUrl && (
                                    <button
                                      type="button"
                                      onClick={() => setLightboxPhoto(rev.photoUrl || null)}
                                      className="relative w-16 h-20 border border-surface-200 hover:border-black overflow-hidden block transition"
                                    >
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={rev.photoUrl}
                                        alt={`Foto de ${rev.author}`}
                                        className="w-full h-full object-cover"
                                      />
                                    </button>
                                  )}

                                  <div className="flex items-center justify-between pt-1">
                                    {rev.instagramHandle ? (
                                      <a
                                        href={`https://www.instagram.com/${rev.instagramHandle.replace(/^@/, '')}/`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[10px] text-surface-400 hover:text-black transition"
                                      >
                                        {rev.instagramHandle}
                                      </a>
                                    ) : (
                                      <span />
                                    )}

                                    <button
                                      type="button"
                                      disabled={alreadyVoted}
                                      onClick={() => handleHelpfulVote(rev.id)}
                                      className={`inline-flex items-center gap-1 text-[10px] transition ${
                                        alreadyVoted
                                          ? 'text-black font-medium'
                                          : 'text-surface-400 hover:text-black'
                                      }`}
                                    >
                                      <ThumbsUp className="w-3 h-3" strokeWidth={1.5} />
                                      <span>Útil ({rev.helpfulCount || 0})</span>
                                    </button>
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Photo Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxPhoto(null)}
            className="absolute top-5 right-5 p-2 bg-white text-black"
            aria-label="Cerrar foto"
          >
            <X className="w-4 h-4" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxPhoto}
            alt="Foto de clienta Hachiko"
            className="max-h-[85vh] max-w-[90vw] object-contain border border-white/20"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Minimal Size Guide Modal */}
      {isSizeGuideOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70">
          <div className="bg-white max-w-lg w-full p-6 sm:p-8 border border-surface-200 shadow-2xl relative animate-fade-in">
            <button
              onClick={() => setIsSizeGuideOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-surface-400 hover:text-black"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <p className="text-[10px] uppercase tracking-[0.22em] text-surface-500 mb-1">
              Referencia en centímetros
            </p>
            <h3 className="text-2xl font-serif font-light text-black mb-5">
              Guía de Tallas
            </h3>

            <table className="w-full text-xs text-left">
              <thead className="border-b border-surface-200 text-[10px] uppercase tracking-[0.16em] text-surface-500">
                <tr>
                  <th className="py-2.5 pr-3 font-medium">Talla</th>
                  <th className="py-2.5 px-3 font-medium">Busto (cm)</th>
                  <th className="py-2.5 px-3 font-medium">Cintura (cm)</th>
                  <th className="py-2.5 pl-3 font-medium">Cadera (cm)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100 text-black">
                <tr><td className="py-2.5 pr-3 font-semibold text-black">XS (34/36)</td><td className="py-2.5 px-3">80 – 84</td><td className="py-2.5 px-3">60 – 64</td><td className="py-2.5 pl-3">88 – 92</td></tr>
                <tr><td className="py-2.5 pr-3 font-semibold text-black">S (36/38)</td><td className="py-2.5 px-3">85 – 89</td><td className="py-2.5 px-3">65 – 69</td><td className="py-2.5 pl-3">93 – 97</td></tr>
                <tr><td className="py-2.5 pr-3 font-semibold text-black">M (38/40)</td><td className="py-2.5 px-3">90 – 95</td><td className="py-2.5 px-3">70 – 75</td><td className="py-2.5 pl-3">98 – 103</td></tr>
                <tr><td className="py-2.5 pr-3 font-semibold text-black">L (40/42)</td><td className="py-2.5 px-3">96 – 102</td><td className="py-2.5 px-3">76 – 82</td><td className="py-2.5 pl-3">104 – 110</td></tr>
                <tr><td className="py-2.5 pr-3 font-semibold text-black">XL (42/44)</td><td className="py-2.5 px-3">103 – 110</td><td className="py-2.5 px-3">83 – 90</td><td className="py-2.5 pl-3">111 – 118</td></tr>
                <tr><td className="py-2.5 pr-3 font-semibold text-black">XXL (44/46)</td><td className="py-2.5 px-3">111 – 118</td><td className="py-2.5 px-3">91 – 98</td><td className="py-2.5 pl-3">119 – 126</td></tr>
              </tbody>
            </table>

            <p className="mt-5 pt-4 border-t border-surface-200 text-[11px] text-surface-500 font-light">
              ¿Dudas con tu talla? Escríbenos por{' '}
              <a
                href={`https://wa.me/${t.whatsappNumber || '56976689003'}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-black underline underline-offset-4"
              >
                WhatsApp
              </a>{' '}
              y te ayudamos a elegir.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
