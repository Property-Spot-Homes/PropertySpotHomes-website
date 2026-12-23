'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowRight, Map as MapIcon } from 'lucide-react';
import type { HeatmapResponse } from '@/types/price-insights';
import type { InsightsCardConfig } from '@/lib/utils/insights-config';
import { InsightCardShell } from './InsightCardShell';
import { InsightEmptyState } from './InsightEmptyState';
import { useInView } from './useInView';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatPricePsf } from '@/lib/utils/format-indian';

const LazyHeatmapMap = dynamic(
  () => import('./PropertyRatesHeatmapMap').then((mod) => mod.PropertyRatesHeatmapMap),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[146px] w-full rounded-xl" />,
  }
);

interface PropertyRatesHeatmapCardProps {
  data: HeatmapResponse;
  isProduction: boolean;
  isLoading?: boolean;
  cardConfig?: InsightsCardConfig;
  onSelectTab?: (tabSlug: string) => void;
  onExploreInsights?: () => void;
}

export function PropertyRatesHeatmapCard({
  data,
  isProduction,
  isLoading = false,
  cardConfig,
  onSelectTab,
  onExploreInsights,
}: PropertyRatesHeatmapCardProps) {
  const [containerRef, isVisible] = useInView('200px');

  return (
    <div ref={containerRef} className="h-full">
      <InsightCardShell
        title="Property Rates Heatmap"
        localityName={data.localityName}
        pastelClassName="bg-[#F5F0FA]"
        accentIconClassName="text-brand-purple"
        icon={<MapIcon className="w-4 h-4 text-brand-purple" />}
        iconAriaLabel={`Explore ${data.localityName} insights`}
        onIconClick={onExploreInsights}
        insight={data.insight}
        sourceLabel={`Source: ${data.sourceLabel}`}
        periodLabel={data.periodLabel}
        isSample={data.isSample}
        isLoading={isLoading}
        cardConfig={cardConfig}
        footerAction={
          <Link
            href={data.exploreHref}
            className="inline-flex items-center justify-center gap-1.5 w-full rounded-full border border-border bg-surface px-4 py-1.5 text-xs font-semibold text-ink hover:bg-ink hover:text-white transition-colors"
          >
            <span>Explore {data.localityName} insights</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        }
      >
        {!data.hasEnoughData ? (
          <InsightEmptyState
            description={`Not enough corridor localities have published benchmark rates yet.`}
          />
        ) : (
          <div className="space-y-2">
            {isVisible ? (
              <LazyHeatmapMap
                markers={data.markers}
                activeTabSlug={data.localitySlug}
                isProduction={isProduction}
                onSelectTab={onSelectTab}
              />
            ) : (
              <Skeleton className="h-[146px] w-full rounded-xl" />
            )}

            {/* Sequential Price Scale Legend & Source Disclosure */}
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[10px] text-body">
              <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5" aria-label="Price per sq.ft color scale">
                {data.legendBuckets.map((bucket) => (
                  <span key={bucket.index} className="inline-flex items-center gap-1">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: bucket.color }}
                      aria-hidden="true"
                    />
                    <span>{bucket.label}</span>
                  </span>
                ))}
              </div>
              <span className="text-[10px] font-medium text-muted">
                Click marker to switch
              </span>
            </div>

            {/* Screen-reader accessible table */}
            <table className="sr-only">
              <caption>Corridor property rates heatmap</caption>
              <thead>
                <tr>
                  <th>Locality</th>
                  <th>Corridor</th>
                  <th>Rate</th>
                  <th>Source</th>
                  <th>Period</th>
                </tr>
              </thead>
              <tbody>
                {data.markers.map((m) => (
                  <tr key={m.id}>
                    <td>{m.name}</td>
                    <td>{m.tabName}</td>
                    <td>{formatPricePsf(m.ratePsf, false)}</td>
                    <td>{m.source}</td>
                    <td>{m.periodLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </InsightCardShell>
    </div>
  );
}
