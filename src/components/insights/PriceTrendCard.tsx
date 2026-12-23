'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { PriceTrendResponse } from '@/types/price-insights';
import type { InsightsCardConfig } from '@/lib/utils/insights-config';
import { InsightCardShell } from './InsightCardShell';
import { InsightEmptyState } from './InsightEmptyState';
import { useInView } from './useInView';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatPricePsf } from '@/lib/utils/format-indian';
import { cn } from '@/components/ui/Button';

const LazyPriceTrendChart = dynamic(
  () => import('./PriceTrendChart').then((mod) => mod.PriceTrendChart),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[175px] w-full rounded-xl" />,
  }
);

interface PriceTrendCardProps {
  data: PriceTrendResponse;
  isLoading?: boolean;
  cardConfig?: InsightsCardConfig;
  onExploreTrend?: () => void;
}

export function PriceTrendCard({
  data,
  isLoading = false,
  cardConfig,
  onExploreTrend,
}: PriceTrendCardProps) {
  const [containerRef, shouldRenderChart] = useInView('200px');

  const badgeTone =
    data.direction === 'up'
      ? 'bg-success-light text-success'
      : data.direction === 'down'
      ? 'bg-error-light text-error'
      : 'bg-gray-100 text-body';

  const TrendDirectionIcon =
    data.direction === 'up'
      ? TrendingUp
      : data.direction === 'down'
      ? TrendingDown
      : Minus;

  return (
    <div ref={containerRef} className="h-full">
      <InsightCardShell
        title="Price Trend"
        localityName={data.localityName}
        pastelClassName="bg-[#FDF2EE]"
        accentIconClassName="text-brand-orange"
        icon={<TrendingUp className="w-4 h-4 text-brand-orange" />}
        iconAriaLabel={`View full price trend in ${data.localityName}`}
        onIconClick={onExploreTrend}
        insight={data.insight}
        sourceLabel={`Source: ${data.sourceLabel}`}
        periodLabel={data.periodLabel}
        isSample={data.isSample}
        isLoading={isLoading}
        cardConfig={cardConfig}
      >
        {!data.hasEnoughData ? (
          <InsightEmptyState description="Quarterly trends appear once at least 2 quarters of carpet-area listings are recorded.">
            {data.fallback?.readyReckoner || data.fallback?.registration ? (
              <div className="pt-2 border-t border-border/70 flex flex-col gap-1.5 text-xs">
                {data.fallback.readyReckoner ? (
                  <div className="flex items-center justify-between bg-white rounded-lg px-3 py-1.5 border border-border/60">
                    <span className="text-body">
                      Ready Reckoner ({data.fallback.readyReckoner.year})
                    </span>
                    <span className="font-bold text-ink">
                      {formatPricePsf(data.fallback.readyReckoner.ratePsf, false)}
                    </span>
                  </div>
                ) : null}
                {data.fallback.registration ? (
                  <div className="flex items-center justify-between bg-white rounded-lg px-3 py-1.5 border border-border/60">
                    <span className="text-body">IGR Rate (agreement basis)</span>
                    <span className="font-bold text-ink">
                      {formatPricePsf(data.fallback.registration.avgRatePsf, false)}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : null}
          </InsightEmptyState>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                  Avg. Asking (Carpet)
                </p>
                <p className="text-xl font-extrabold font-heading text-ink">
                  {data.latestAvgPsf !== null ? formatPricePsf(data.latestAvgPsf, false) : '—'}
                </p>
              </div>
              {data.qoqChangePct !== null ? (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
                    badgeTone
                  )}
                >
                  <TrendDirectionIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {data.qoqChangePct > 0 ? '+' : ''}
                    {data.qoqChangePct.toFixed(1)}% QoQ
                  </span>
                </span>
              ) : null}
            </div>

            {shouldRenderChart ? (
              <LazyPriceTrendChart points={data.points} localityName={data.localityName} />
            ) : (
              <Skeleton className="h-[175px] w-full rounded-xl" />
            )}
          </div>
        )}
      </InsightCardShell>
    </div>
  );
}
