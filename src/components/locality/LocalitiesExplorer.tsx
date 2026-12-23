'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Locality, Region } from '@/lib/types';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import { MapPin, ArrowRight, TrendingUp, Search, Sparkles } from 'lucide-react';

interface LocalitiesExplorerProps {
  initialLocalities: Locality[];
}

export function LocalitiesExplorer({ initialLocalities }: LocalitiesExplorerProps) {
  const [selectedRegion, setSelectedRegion] = React.useState<string>('all');
  const [searchQuery, setSearchQuery] = React.useState('');

  const regions: Region[] = ['Vasai-Virar', 'Western Suburbs', 'Palghar'];

  const filteredLocalities = React.useMemo(() => {
    return initialLocalities.filter((loc) => {
      if (selectedRegion !== 'all' && loc.region !== selectedRegion) return false;
      if (
        searchQuery &&
        !loc.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !loc.description.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [initialLocalities, selectedRegion, searchQuery]);

  return (
    <div className="bg-surface min-h-screen py-10 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-orange/10 px-4 py-1.5 text-xs font-semibold text-brand-orange mb-3">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Palghar to Andheri Western Suburbs Corridor</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-heading text-ink tracking-tight">
            Explore All Localities
          </h1>
          <p className="mt-3 text-base text-body">
            Get accurate per-sq.ft rate benchmarks, neighborhood guides, and verified active property listings across Mumbai&apos;s prime suburban growth belt.
          </p>

          {/* Search Input Bar */}
          <div className="mt-8 max-w-md mx-auto relative">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-muted" />
            <input
              type="text"
              placeholder="Search locality name (e.g. Vasai, Virar, Naigaon)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 shadow-sm"
            />
          </div>

          {/* Region Tabs */}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              onClick={() => setSelectedRegion('all')}
              className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                selectedRegion === 'all'
                  ? 'bg-brand-orange text-white shadow-sm'
                  : 'bg-white text-body hover:text-ink border border-border'
              }`}
            >
              All Regions ({initialLocalities.length})
            </button>
            {regions.map((reg) => {
              const count = initialLocalities.filter((l) => l.region === reg).length;
              return (
                <button
                  key={reg}
                  onClick={() => setSelectedRegion(reg)}
                  className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    selectedRegion === reg
                      ? 'bg-brand-orange text-white shadow-sm'
                      : 'bg-white text-body hover:text-ink border border-border'
                  }`}
                >
                  {reg} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Localities Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredLocalities.map((loc) => (
            <Link
              key={loc.id}
              href={`/properties-in-${loc.slug}`}
              className="group bg-white rounded-2xl border border-border overflow-hidden shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-lg flex flex-col"
            >
              {/* Locality Thumbnail */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100">
                <Image
                  src={loc.cover_image || '/placeholder-property.jpg'}
                  alt={loc.name}
                  fill
                  unoptimized={!isConfiguredNextImageSrc(loc.cover_image || '/placeholder-property.jpg')}
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-md text-[11px] font-bold text-ink">
                  {loc.region}
                </div>

                <div className="bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs absolute">
                  {loc.avg_price_sqft > 0 ? (
                    <div className="flex items-center gap-1 font-semibold text-brand-orange">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>₹ {loc.avg_price_sqft.toLocaleString('en-IN')} / sq.ft</span>
                    </div>
                  ) : (
                    <span className="text-gray-200 font-medium">Explore Homes</span>
                  )}
                  <span className="text-gray-300">{loc.published_property_count ?? loc.listing_count} Listings</span>
                </div>
              </div>

              {/* Locality Details */}
              <div className="p-5 flex flex-col flex-1 justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold font-heading text-ink group-hover:text-brand-orange transition-colors">
                    {loc.name}
                  </h3>
                  <p className="mt-1 text-xs text-body line-clamp-2 leading-relaxed">
                    {loc.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-border flex items-center justify-between text-xs font-semibold text-brand-orange">
                  <span>View Properties</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          ))}
        </div>

        {filteredLocalities.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-border">
            <MapPin className="h-10 w-10 text-muted mx-auto mb-2 opacity-50" />
            <h3 className="text-base font-bold text-ink">No Localities Found</h3>
            <p className="text-xs text-muted mt-1">Try another search keyword or clear filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}
