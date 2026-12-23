import Link from 'next/link';
import { getRecentProperties } from '@/lib/api/properties';
import { PropertyCard } from './PropertyCard';
import { Clock, ArrowRight } from 'lucide-react';
import { Property } from '@/lib/types';

interface RecentlyAddedProps {
  properties?: Property[];
}

export async function RecentlyAdded({ properties }: RecentlyAddedProps = {}) {
  const recentProperties = properties ?? (await getRecentProperties(6));

  if (recentProperties.length === 0) {
    return null;
  }

  return (
    <section className="py-10 sm:py-16 bg-surface border-b border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-purple mb-1">
              <Clock className="h-3.5 w-3.5" />
              <span>Fresh Market Additions</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-ink">
              Recently Listed Properties
            </h2>
          </div>
          <Link
            href="/buy"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-purple hover:text-brand-purple/80 transition-colors"
          >
            <span>Explore All Listings</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex items-stretch overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-6 pb-4 sm:pb-8 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {recentProperties.map((prop) => (
            <div key={prop.id} className="w-[78vw] sm:w-[350px] lg:w-[400px] flex-shrink-0 snap-start flex">
              <PropertyCard property={prop} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
