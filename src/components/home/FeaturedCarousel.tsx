import Link from 'next/link';
import { getFeaturedProperties } from '@/lib/api/properties';
import { PropertyCard } from './PropertyCard';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Property } from '@/lib/types';

interface FeaturedCarouselProps {
  properties?: Property[];
}

export async function FeaturedCarousel({ properties }: FeaturedCarouselProps = {}) {
  const featuredProperties = properties ?? (await getFeaturedProperties(6));

  if (featuredProperties.length === 0) {
    return null;
  }

  return (
    <section className="py-10 sm:py-16 bg-white border-b border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-orange mb-1">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Handpicked Premium Homes</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-ink">
              Featured Properties
            </h2>
          </div>
          <Link
            href="/buy"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-orange hover:text-brand-orange/80 transition-colors"
          >
            <span>View All Featured</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Property Carousel */}
        <div className="flex overflow-x-auto snap-x snap-mandatory hide-scrollbar gap-4 sm:gap-6 pb-4 sm:pb-6 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          {featuredProperties.map((prop) => (
            <div key={prop.id} className="snap-start shrink-0 w-[78vw] sm:w-[45vw] lg:w-[350px]">
              <PropertyCard property={prop} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
