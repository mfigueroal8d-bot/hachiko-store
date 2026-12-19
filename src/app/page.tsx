import React, { Suspense } from 'react';
import { HeroBanner } from '@/components/HeroBanner';
import { MarqueeBanner } from '@/components/MarqueeBanner';
import { ProductGrid } from '@/components/ProductGrid';
import { BrandStory } from '@/components/BrandStory';
import { ReviewsSection } from '@/components/ReviewsSection';
import { InstagramSection } from '@/components/InstagramSection';

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen w-full min-w-0">
      <HeroBanner />
      <MarqueeBanner />
      <Suspense fallback={<div className="py-24 text-center text-xs text-surface-400">Cargando tienda...</div>}>
        <ProductGrid />
      </Suspense>
      <BrandStory />
      <ReviewsSection />
      <InstagramSection />
    </div>
  );
}
