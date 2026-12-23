'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { BarChart3 } from 'lucide-react';
import type { AskingPriceHistogramResponse } from '@/types/price-insights';
import type { InsightsCardConfig } from '@/lib/utils/insights-config';
import { InsightCardShell } from './InsightCardShell';
import { InsightEmptyState } from './InsightEmptyState';
import { useInView } from './useInView';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatPricePsf } from '@/lib/utils/format-indian';

const LazyAskingPriceChart = dynamic(
  () => import('./AskingPriceChart').then((mod) => mod.AskingPriceChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[175px] w-full rounded-xl" />,
  }
);

interface AskingPriceCardProps {
  data: AskingPriceHistogramResponse;
  isLoading?: boolean;
  cardConfig?: InsightsCardConfig;
  onExploreAskingPrice?: () => void;
}

export function AskingPriceCard({
  data,
  isLoading = false,
  cardConfig,
  onExploreAskingPrice,
}: AskingPriceCardProps) {
  const [containerRef, shouldRenderChart] = useInView('200px');

  return (
    <div ref={containerRef} className="h-full">
      <InsightCardShell
        title="Asking Price"
        localityName={data.localityName}
        pastelClassName="bg-[#FCF0F5]"
        accentIconClassName="text-brand-rose"
        icon={<BarChart3 className="w-4 h-4 text-brand-rose" />}
        iconAriaLabel={`Browse sale listings in ${data.localityName}`}
        onIconClick={onExploreAskingPrice}
        insight={data.insight}
        sourceLabel={`Source: ${data.sourceLabel}`}
        periodLabel={data.periodLabel}
        isSample={data.isSample}
        isLoading={isLoading}
        cardConfig={cardConfig}
      >
        {!data.hasEnoughData ? (
          <InsightEmptyState
            description={
              data.totalListings === 0
                ? `No published sale listings with carpet area yet in ${data.localityName}.`
                : `Only ${data.totalListings} published sale listing${data.totalListings === 1 ? '' : 's'} in ${data.localityName}; at least 5 are needed for a distribution.`
            }
          />
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Median Rate (Carpet)
                </p>
                <p className="text-xl font-extrabold font-heading text-ink">
                  {data.medianPricePsf !== null ? formatPricePsf(data.medianPricePsf, false) : '—'}
                </p>
              </div>
              <span className="inline-flex items-center rounded-full bg-brand-rose/10 text-brand-rose px-2.5 py-1 text-xs font-semibold">
                {data.totalListings} listings
              </span>
            </div>

            {shouldRenderChart ? (
              <LazyAskingPriceChart buckets={data.buckets} localityName={data.localityName} />
            ) : (
              <Skeleton className="h-[175px] w-full rounded-xl" />
            )}
          </div>
        )}
      </InsightCardShell>
    </div>
  );
}
