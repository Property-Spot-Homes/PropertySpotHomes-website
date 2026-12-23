'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { TrendingUp, ArrowRight, Building } from 'lucide-react';
import { Property } from '@/lib/types';
import { PriceGuideGroupItem, getPriceGuideGroups } from '@/lib/api/price-guide';
import { computePriceGuideGroupStats } from '@/lib/utils/price-guide-stats';

const formatPrice = (price: number) => {
  if (price >= 10000000) return `₹${(price / 10000000).toFixed(2)} Cr`;
  if (price >= 100000) return `₹${(price / 100000).toFixed(2)} Lakh`;
  return `₹${price.toLocaleString('en-IN')}`;
};

interface PropertyPriceGuideProps {
  properties?: Property[];
  initialGroups?: PriceGuideGroupItem[];
}

export function PropertyPriceGuide({
  properties = [],
  initialGroups = [],
}: PropertyPriceGuideProps) {
  const [groups, setGroups] = useState<PriceGuideGroupItem[]>(initialGroups);

  useEffect(() => {
    if (initialGroups.length === 0) {
      getPriceGuideGroups().then((fetched) => {
        if (fetched && fetched.length > 0) {
          setGroups(fetched);
        }
      });
    }
  }, [initialGroups]);

  const calculateStats = (group: PriceGuideGroupItem) => {
    if (group.resolvedStats && group.resolvedStats.count > 0) {
      return group.resolvedStats;
    }

    return computePriceGuideGroupStats(group, properties, { allowManualFallback: true });
  };

  if (!groups || groups.length === 0) return null;

  return (
    <section className="py-20 bg-surface border-y border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="flex items-center justify-center w-12 h-12 bg-brand-orange/10 rounded-2xl mx-auto mb-6 text-brand-orange">
            <TrendingUp className="w-6 h-6" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-ink font-heading mb-4">
            Property Price Guide
          </h2>
          <p className="text-lg text-body">
            Get an idea of current property prices based on available Property Spot Homes listings.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {groups.map((group) => {
            const stats = calculateStats(group);

            // Generate link parameters dynamically based on rules
            const params = new URLSearchParams();
            if (group.propertyCategory !== 'Any') params.append('propertyType', group.propertyCategory);
            if (group.configuration !== 'Any') params.append('config', group.configuration);
            const viewLink = `/buy${params.toString() ? `?${params.toString()}` : ''}`;

            return (
              <div
                key={group.id}
                className="bg-white rounded-2xl p-6 border border-border shadow-sm hover:shadow-md transition-shadow flex flex-col h-full"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center">
                    <Building className="w-5 h-5 text-muted" />
                  </div>
                  <h3 className="text-xl font-bold text-ink">{group.displayName}</h3>
                </div>

                {!stats || (stats.count === 0 && group.priceSourceMode === 'auto') ? (
                  <div className="flex-1 flex items-center justify-center text-sm font-semibold text-muted bg-surface/50 rounded-lg p-6 text-center">
                    No current listings available
                  </div>
                ) : (
                  <div className="flex-1 space-y-6">
                    <div>
                      <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">
                        Starting From
                      </p>
                      <p className="text-2xl font-extrabold text-ink">{formatPrice(stats.min)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">
                        Average Price
                      </p>
                      <p className="text-xl font-bold text-brand-orange">{formatPrice(stats.avg)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">
                        Up To
                      </p>
                      <p className="text-lg font-bold text-ink">{formatPrice(stats.max)}</p>
                    </div>

                    {group.showListingCount && (
                      <div className="pt-4 border-t border-border mt-auto">
                        <p className="text-sm font-medium text-body">
                          <span className="font-bold text-ink">{stats.count}</span> available propert
                          {stats.count === 1 ? 'y' : 'ies'}
                        </p>
                      </div>
                    )}

                    <div className="pt-2">
                      <Link
                        href={viewLink}
                        className="flex items-center text-sm font-bold text-brand-orange hover:text-brand-orange/80 transition-colors"
                      >
                        View Properties <ArrowRight className="w-4 h-4 ml-1" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
