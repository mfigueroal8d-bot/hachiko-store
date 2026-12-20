'use client';

import React, { useState, useEffect } from 'react';
import { Review, Product, ReviewFit } from '@/types';
import { compressImageForUpload } from '@/lib/client-image';
import { Star, PenLine, X, Camera, CheckCircle2, ThumbsUp } from 'lucide-react';

const FIT_LABELS: Record<ReviewFit, string> = {
  small: 'Queda pequeño',
  true_to_size: 'Talla exacta',
  large: 'Queda holgado',
};

export function ReviewsSection() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'photos' | 'verified'>('all');
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [votedIds, setVotedIds] = useState<string[]>([]);

  // Submission state
  const [author, setAuthor] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [sizePurchased, setSizePurchased] = useState('');
  const [fit, setFit] = useState<ReviewFit>('true_to_size');
  const [orderNumber, setOrderNumber] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/reviews', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({ reviews: [] })),
      fetch('/api/products', { cache: 'no-store' }).then((r) => r.json()).catch(() => ({ products: [] })),
    ])
      .then(([revData, prodData]) => {
        if (Array.isArray(revData?.reviews)) setReviews(revData.reviews);
        if (Array.isArray(prodData?.products)) setProducts(prodData.products);
      })
      .finally(() => setIsLoading(false));

    try {
      const savedVotes = JSON.parse(localStorage.getItem('hachiko_helpful_votes') || '[]');
      if (Array.isArray(savedVotes)) setVotedIds(savedVotes);
    } catch {
      // ignore
    }
  }, []);

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPhoto(true);
    setFeedback(null);
    try {
      const prepared = await compressImageForUpload(file, 1400, 1.8);
      const fd = new FormData();
      fd.append('file', prepared);
      const res = await fetch('/api/reviews/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setPhotoUrl(data.url);
      } else {
        setFeedback({ text: data.error || 'No se pudo subir la foto.', isError: true });
      }
    } catch {
      setFeedback({ text: 'Error de conexión al subir la foto.', isError: true });
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author,
          instagramHandle,
          productId: selectedProduct?.id || undefined,
          productName: selectedProduct?.name || 'Experiencia Hachiko',
          sizePurchased: sizePurchased || undefined,
          fit: selectedProduct ? fit : undefined,
          orderNumber: orderNumber.trim() || undefined,
          photoUrl: photoUrl || undefined,
          rating,
          comment,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ text: data.error || 'No se pudo enviar tu opinión.', isError: true });
        return;
      }

      if (data.review) {
        setReviews((prev) => [data.review, ...prev]);
      }
      setAuthor('');
      setInstagramHandle('');
      setSelectedProductId('');
      setSizePurchased('');
      setFit('true_to_size');
      setOrderNumber('');
      setRating(5);
      setComment('');
      setPhotoUrl('');
      setFeedback({
        text: data.review?.verified
          ? '¡Gracias! Tu opinión fue publicada con insignia de Compra Verificada.'
          : 'Gracias por compartir tu opinión con Hachiko.',
      });
      setTimeout(() => {
        setIsFormOpen(false);
        setFeedback(null);
      }, 2000);
    } catch {
      setFeedback({ text: 'Error de conexión al publicar tu opinión.', isError: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleHelpful = async (reviewId: string) => {
    if (votedIds.includes(reviewId)) return;
    try {
      const res = await fetch('/api/reviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reviewId }),
      });
      const data = await res.json();
      if (res.ok) {
        setReviews((prev) =>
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

  const withPhotosCount = reviews.filter((r) => Boolean(r.photoUrl)).length;
  const verifiedCount = reviews.filter((r) => Boolean(r.verified)).length;
  const displayedReviews = reviews.filter((r) => {
    if (filter === 'photos') return Boolean(r.photoUrl);
    if (filter === 'verified') return Boolean(r.verified);
    return true;
  });

  return (
    <section id="opiniones" className="w-full max-w-full py-16 sm:py-24 bg-white overflow-x-clip">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-lg mx-auto mb-10">
          <p className="text-[10px] uppercase tracking-[0.26em] text-surface-400 mb-3">
            Comunidad
          </p>

          {averageRating && (
            <div className="inline-flex items-center gap-2.5 border border-surface-300 px-4 py-1.5 mb-5">
              <div className="flex items-center gap-0.5 text-black">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-3.5 h-3.5 ${
                      n <= Math.round(Number(averageRating)) ? 'fill-black text-black' : 'text-surface-300'
                    }`}
                    strokeWidth={1.5}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-black">{averageRating}/5</span>
              <span className="text-surface-300">|</span>
              <span className="text-xs text-surface-600 font-light">
                {reviews.length} {reviews.length === 1 ? 'reseña' : 'reseñas'}
              </span>
            </div>
          )}

          <h2 className="text-3xl sm:text-4xl font-serif font-medium text-black">
            Valoraciones de nuestras clientas
          </h2>
          <p className="text-xs sm:text-sm text-surface-500 mt-3 font-light leading-relaxed">
            Experiencias, calce y fotos reales de quienes visten Hachiko.
          </p>

          <div className="mt-6">
            <button
              type="button"
              onClick={() => setIsFormOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-6 py-3 border border-black text-black hover:bg-black hover:text-white text-[11px] uppercase tracking-[0.2em] transition"
            >
              {isFormOpen ? (
                <>
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Cerrar formulario</span>
                </>
              ) : (
                <>
                  <PenLine className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Escribir reseña</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        {reviews.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
            {(
              [
                ['all', `Todas (${reviews.length})`],
                ['photos', `Con foto (${withPhotosCount})`],
                ['verified', `Compras verificadas (${verifiedCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-4 py-1.5 text-[10px] uppercase tracking-[0.18em] border transition ${
                  filter === key
                    ? 'bg-black text-white border-black'
                    : 'bg-white text-surface-600 border-surface-300 hover:border-black'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Review Submission Form */}
        {isFormOpen && (
          <div className="max-w-xl mx-auto mb-14 bg-ivory border border-surface-200 p-6 sm:p-8 animate-fade-in">
            <h3 className="text-xl font-serif font-light text-black mb-1">
              Comparte tu experiencia
            </h3>
            <p className="text-xs text-surface-500 font-light mb-6">
              Tu reseña y foto real ayudan a otras clientas a elegir su talla ideal.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Rating Stars */}
              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-2">
                  Calificación
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 transition hover:scale-110"
                      aria-label={`${star} estrellas`}
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= rating ? 'fill-black text-black' : 'text-surface-300'
                        }`}
                        strokeWidth={1.5}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-1.5">
                    Nombre *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Valentina M."
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-white border border-surface-300 focus:outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-1.5">
                    Instagram (opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="@tuusuario"
                    value={instagramHandle}
                    onChange={(e) => setInstagramHandle(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-white border border-surface-300 focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-1.5">
                    Prenda
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSelectedProductId(id);
                      const prod = products.find((p) => p.id === id);
                      setSizePurchased(prod?.sizes?.[0] || '');
                    }}
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-white border border-surface-300 focus:outline-none focus:border-black"
                  >
                    <option value="">Experiencia general en tienda</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-1.5">
                    N° Pedido (opc. para compra verificada)
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: HACH-4170"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs font-mono bg-white border border-surface-300 focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              {selectedProduct && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-1.5">
                      Talla comprada
                    </label>
                    <select
                      value={sizePurchased}
                      onChange={(e) => setSizePurchased(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-white border border-surface-300 focus:outline-none focus:border-black"
                    >
                      {selectedProduct.sizes.map((sz) => (
                        <option key={sz} value={sz}>
                          Talla {sz}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-1.5">
                      ¿Cómo te quedó el calce?
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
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
                          onClick={() => setFit(val)}
                          className={`py-2.5 text-[10px] border transition ${
                            fit === val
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
              )}

              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-1.5">
                  Tu reseña *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Cuéntanos sobre el calce, la tela o tu experiencia de compra..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-white border border-surface-300 focus:outline-none focus:border-black resize-none"
                />
              </div>

              {/* Photo Upload */}
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-surface-300 hover:border-black text-[10px] uppercase tracking-[0.16em] text-black cursor-pointer transition">
                  <Camera className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>
                    {isUploadingPhoto
                      ? 'Subiendo foto...'
                      : photoUrl
                      ? 'Cambiar foto'
                      : 'Subir foto real (opcional)'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleUploadPhoto}
                  />
                </label>
                {photoUrl && (
                  <div className="relative w-12 h-14 border border-black overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoUrl} alt="Vista previa" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotoUrl('')}
                      className="absolute top-0 right-0 bg-black text-white p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {feedback && (
                <p className={`text-xs ${feedback.isError ? 'text-red-700' : 'text-black'}`}>
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting || isUploadingPhoto}
                className="w-full py-3.5 bg-black hover:bg-surface-800 text-white text-[11px] uppercase tracking-[0.22em] font-medium transition disabled:opacity-50"
              >
                {isSubmitting ? 'Publicando...' : 'Publicar reseña'}
              </button>
            </form>
          </div>
        )}

        {/* Real Reviews Grid or Quiet Empty State */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 bg-surface-50 animate-pulse border border-surface-100" />
            ))}
          </div>
        ) : displayedReviews.length === 0 ? (
          <div className="max-w-lg mx-auto text-center py-10 px-6 border border-surface-200/80 bg-ivory/60">
            <p className="text-xs text-surface-500 font-light leading-relaxed">
              {reviews.length === 0
                ? 'Aún no hay reseñas publicadas. Si ya tienes una prenda Hachiko, te invitamos a ser la primera en compartir tu experiencia.'
                : 'No hay reseñas con este filtro todavía.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedReviews.map((review) => {
              const alreadyVoted = votedIds.includes(review.id);
              return (
                <article
                  key={review.id}
                  className="bg-white border border-surface-200 flex flex-col justify-between overflow-hidden"
                >
                  {review.photoUrl && (
                    <button
                      type="button"
                      onClick={() => setLightboxPhoto(review.photoUrl || null)}
                      className="relative w-full aspect-[4/3] bg-surface-100 overflow-hidden block border-b border-surface-200 group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={review.photoUrl}
                        alt={`Foto de ${review.author} — ${review.productName}`}
                        loading="lazy"
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      />
                    </button>
                  )}

                  <div className="p-6 flex flex-col justify-between flex-1">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-0.5 text-black">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`w-3.5 h-3.5 ${
                                n <= review.rating ? 'fill-black text-black' : 'text-surface-200'
                              }`}
                              strokeWidth={1.5}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] text-surface-400 font-light">{review.date}</span>
                      </div>

                      {(review.verified || review.sizePurchased || review.fit) && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {review.verified && (
                            <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-[0.14em] bg-black text-white px-2 py-0.5 font-medium">
                              <CheckCircle2 className="w-2.5 h-2.5 text-red-400" />
                              <span>Compra verificada</span>
                            </span>
                          )}
                          {review.sizePurchased && (
                            <span className="text-[10px] px-2 py-0.5 bg-ivory border border-surface-200 text-black">
                              Talla {review.sizePurchased}
                            </span>
                          )}
                          {review.fit && (
                            <span className="text-[10px] px-2 py-0.5 bg-ivory border border-surface-200 text-black">
                              {FIT_LABELS[review.fit]}
                            </span>
                          )}
                        </div>
                      )}

                      <p className="text-xs sm:text-sm text-surface-700 leading-relaxed font-light italic mb-5">
                        &ldquo;{review.comment}&rdquo;
                      </p>
                    </div>

                    <div className="pt-4 border-t border-surface-100 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-black truncate">{review.author}</p>
                        <p className="text-[11px] text-surface-400 font-light truncate">
                          {review.productName}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        {review.instagramHandle && (
                          <a
                            href={`https://www.instagram.com/${review.instagramHandle.replace(/^@/, '')}/`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] text-surface-500 hover:text-black transition"
                          >
                            {review.instagramHandle}
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={alreadyVoted}
                          onClick={() => handleHelpful(review.id)}
                          className={`inline-flex items-center gap-1 text-[10px] transition ${
                            alreadyVoted
                              ? 'text-black font-medium'
                              : 'text-surface-400 hover:text-black'
                          }`}
                          title="Marcar reseña como útil"
                        >
                          <ThumbsUp className="w-3 h-3" strokeWidth={1.5} />
                          <span>{review.helpfulCount || 0}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Photo Lightbox */}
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
            alt="Foto de reseña Hachiko"
            className="max-h-[85vh] max-w-[90vw] object-contain border border-white/20"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
