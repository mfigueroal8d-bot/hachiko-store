'use client';

import React from 'react';
import Image from 'next/image';
import { REVIEWS } from '@/data/reviews';
import { Star, CheckCircle, Heart } from 'lucide-react';

export function ReviewsSection() {
  return (
    <section className="py-20 sm:py-28 bg-surface-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Humanized Warm Header (No rigid boxes or borders) */}
        <div className="text-center max-w-xl mx-auto mb-16">
          <div className="flex items-center justify-center gap-1.5 text-amber-500 mb-3">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-amber-500 text-amber-500" />
            ))}
            <span className="text-xs font-bold text-black ml-1.5 tracking-wider">
              4.9 DE 5.0
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-serif text-black font-light leading-tight">
            Amor de Nuestras Clientas
          </h2>
          <p className="text-sm text-surface-500 mt-3 font-normal leading-relaxed">
            Historias y fotos reales de mujeres en todo Chile que eligieron Hachiko para momentos inolvidables.
          </p>
        </div>

        {/* Humanized Organic Testimonials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 sm:gap-8">
          {REVIEWS.map((review) => (
            <div
              key={review.id}
              className="flex flex-col justify-between p-2 rounded-2xl transition duration-300 group hover:-translate-y-1"
            >
              <div>
                {/* Photo with organic rounded corners */}
                {review.photoUrl && (
                  <div className="relative aspect-square w-full rounded-2xl overflow-hidden mb-4 shadow-sm bg-surface-100">
                    <Image
                      src={review.photoUrl}
                      alt={review.author}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                  </div>
                )}

                {/* Stars & verified */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex text-amber-500">
                    {[...Array(review.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    ))}
                  </div>
                  {review.verified && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-surface-400 font-medium">
                      <CheckCircle className="w-3 h-3 text-red-600" /> Verificada
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-xs uppercase tracking-wider text-black">
                  {review.author}
                </h3>

                <p className="text-[11px] text-red-600 font-medium mb-2.5">
                  {review.productName}
                </p>

                {/* Human story quote */}
                <p className="text-xs text-surface-600 leading-relaxed font-light italic">
                  &ldquo;{review.comment}&rdquo;
                </p>
              </div>

              <div className="mt-4 pt-3 flex items-center justify-between text-[11px] text-surface-400">
                <span>{review.date}</span>
                <Heart className="w-3 h-3 text-red-400/80 fill-red-400/20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
