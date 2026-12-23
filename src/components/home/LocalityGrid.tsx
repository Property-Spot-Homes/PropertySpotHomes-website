import Link from 'next/link';
import Image from 'next/image';
import { getLocalities } from '@/lib/api/localities';
import { Locality } from '@/lib/types';
import { sortLocalitiesForGrid } from '@/lib/utils/locality-helpers';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import { MapPin, ArrowRight } from 'lucide-react';

interface LocalityGridProps {
  localities?: Locality[];
}

export async function LocalityGrid({ localities }: LocalityGridProps = {}) {
  const allLocalities = localities ?? (await getLocalities());
  // Show featured homepage localities first, then fall back strictly by highest published listing count
  const topLocalities = sortLocalitiesForGrid(allLocalities, {}, 8);

  if (topLocalities.length === 0) {
    return null;
  }

  return (
    <section className="py-10 sm:py-16 bg-surface border-b border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-purple block mb-1">
              Hyperlocal Discovery
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-ink">
              Explore Popular Localities
            </h2>
          </div>
          <Link
            href="/localities"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-purple hover:text-brand-purple/80 transition-colors"
          >
            <span>Browse All {allLocalities.length} Localities</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Locality Grid */}
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 sm:gap-6 pb-4 sm:pb-8 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {topLocalities.map((loc) => (
            <Link
              key={loc.id}
              href={`/properties-in-${loc.slug}`}
              className="w-[66vw] sm:w-[240px] lg:w-[280px] flex-shrink-0 snap-start group relative h-44 sm:h-48 rounded-xl overflow-hidden shadow-card border border-border transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              {/* Cover Image */}
              <Image
                src={loc.cover_image || '/placeholder-property.jpg'}
                alt={loc.name}
                fill
                unoptimized={!isConfiguredNextImageSrc(loc.cover_image || '/placeholder-property.jpg')}
                className="object-cover transition-transform duration-500 group-hover:scale-110"
                sizes="(max-width: 640px) 70vw, (max-width: 1024px) 240px, 280px"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

              {/* Overlay Content */}
              <div className="absolute bottom-0 inset-x-0 p-4 flex flex-col justify-end text-white">
                <div className="flex items-center gap-1 text-xs text-brand-orange font-medium mb-0.5">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span>{loc.region}</span>
                </div>
                <h3 className="text-lg font-bold font-heading text-white group-hover:text-brand-orange transition-colors">
                  {loc.name}
                </h3>
                <div className="flex items-center justify-between text-xs text-gray-300 mt-1">
                  <span>{loc.published_property_count ?? loc.listing_count} Properties</span>
                  {loc.avg_price_sqft > 0 && (
                    <span className="text-white font-medium">₹ {loc.avg_price_sqft.toLocaleString('en-IN')} / sq ft</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
