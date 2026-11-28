import { HeroBanner } from '@/components/HeroBanner';
import { MarqueeBanner } from '@/components/MarqueeBanner';
import { ProductGrid } from '@/components/ProductGrid';
import { OutfitInspo } from '@/components/OutfitInspo';
import { ReviewsSection } from '@/components/ReviewsSection';
import { BrandStory } from '@/components/BrandStory';

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <HeroBanner />
      <MarqueeBanner />
      <ProductGrid />
      <OutfitInspo />
      <ReviewsSection />
      <BrandStory />
    </div>
  );
}
