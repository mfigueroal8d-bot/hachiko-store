'use client';

import React, { useState, useEffect } from 'react';
import { Review, Product } from '@/types';
import { Star, PenLine, X } from 'lucide-react';

export function ReviewsSection() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Submission state
  const [author, setAuthor] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [productName, setProductName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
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
  }, []);

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : null;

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
          productName: productName.trim() || 'Tienda Hachiko',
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
      setProductName('');
      setRating(5);
      setComment('');
      setFeedback({ text: 'Gracias por compartir tu opinión con Hachiko.' });
      setTimeout(() => {
        setIsFormOpen(false);
        setFeedback(null);
      }, 1800);
    } catch {
      setFeedback({ text: 'Error de conexión al publicar tu opinión.', isError: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="opiniones" className="w-full max-w-full py-16 sm:py-24 bg-white overflow-hidden">
      <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-lg mx-auto mb-12">
          <p className="text-[10px] uppercase tracking-[0.26em] text-surface-400 mb-3">
            Comunidad
          </p>

          {/* Real Rating Summary Pill (Inspired by Kadenkas review bar — only shown when real reviews exist) */}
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
                {reviews.length} {reviews.length === 1 ? 'opinión' : 'opiniones'}
              </span>
            </div>
          )}

          <h2 className="text-3xl sm:text-4xl font-serif font-light text-black">
            Opiniones de nuestras clientas
          </h2>
          <p className="text-xs sm:text-sm text-surface-500 mt-3 font-light leading-relaxed">
            Experiencias reales de quienes visten Hachiko.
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
                  <span>Dejar una opinión</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Review Submission Form */}
        {isFormOpen && (
          <div className="max-w-xl mx-auto mb-14 bg-ivory border border-surface-200 p-6 sm:p-8 animate-fade-in">
            <h3 className="text-xl font-serif font-light text-black mb-1">
              Comparte tu experiencia
            </h3>
            <p className="text-xs text-surface-500 font-light mb-6">
              Tu opinión ayuda a otras clientas a elegir su prenda ideal.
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

              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-1.5">
                  Prenda
                </label>
                {products.length > 0 ? (
                  <select
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-white border border-surface-300 focus:outline-none focus:border-black"
                  >
                    <option value="Experiencia Hachiko">Experiencia general en tienda</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    placeholder="Nombre de la prenda o experiencia general"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-base sm:text-xs bg-white border border-surface-300 focus:outline-none focus:border-black"
                  />
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-[0.2em] text-surface-500 mb-1.5">
                  Tu opinión *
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

              {feedback && (
                <p className={`text-xs ${feedback.isError ? 'text-red-700' : 'text-black'}`}>
                  {feedback.text}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-black hover:bg-surface-800 text-white text-[11px] uppercase tracking-[0.22em] font-medium transition disabled:opacity-50"
              >
                {isSubmitting ? 'Publicando...' : 'Publicar opinión'}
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
        ) : reviews.length === 0 ? (
          <div className="max-w-lg mx-auto text-center py-10 px-6 border border-surface-200/80 bg-ivory/60">
            <p className="text-xs text-surface-500 font-light leading-relaxed">
              Aún no hay opiniones publicadas. Si ya tienes una prenda Hachiko, te invitamos a ser la primera en compartir tu experiencia.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {reviews.map((review) => (
              <article
                key={review.id}
                className="bg-white border border-surface-200 p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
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

                  <p className="text-xs sm:text-sm text-surface-700 leading-relaxed font-light italic mb-5">
                    &ldquo;{review.comment}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-surface-100 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-black">{review.author}</p>
                    <p className="text-[11px] text-surface-400 font-light">{review.productName}</p>
                  </div>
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
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
