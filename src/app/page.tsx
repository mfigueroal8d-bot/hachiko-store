import { HeroBanner } from '@/components/HeroBanner';
import { MarqueeBanner } from '@/components/MarqueeBanner';
import { ProductGrid } from '@/components/ProductGrid';
import { BrandStory } from '@/components/BrandStory';

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <HeroBanner />
      <MarqueeBanner />
      <ProductGrid />
      <BrandStory />
    </div>
  );
}
