import React, { Suspense } from 'react';
import { HeroBanner } from '@/components/HeroBanner';
import { ProductGrid } from '@/components/ProductGrid';
import { InstagramSection } from '@/components/InstagramSection';
import { ReviewsSection } from '@/components/ReviewsSection';

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen w-full min-w-0">
      <HeroBanner />
      <Suspense fallback={<div className="py-24 text-center text-xs text-black font-medium">Cargando nuevos ingresos...</div>}>
        <ProductGrid defaultFilter="nuevos" />
      </Suspense>
      <InstagramSection />
      <ReviewsSection />
    </div>
  );
}
