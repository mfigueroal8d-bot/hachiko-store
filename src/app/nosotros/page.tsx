import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BrandStory } from '@/components/BrandStory';
import { InstagramSection } from '@/components/InstagramSection';

export default function NosotrosPage() {
  return (
    <div>
      <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 pt-10 pb-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-surface-400 hover:text-black transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Volver a la tienda</span>
        </Link>
      </div>

      <BrandStory compact={false} />
      <InstagramSection />
    </div>
  );
}
