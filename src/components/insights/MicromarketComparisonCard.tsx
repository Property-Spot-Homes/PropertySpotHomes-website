'use client';

import * as React from 'react';
import { Compass } from 'lucide-react';
import type { MicromarketComparisonResponse } from '@/types/price-insights';
import type { InsightsCardConfig } from '@/lib/utils/insights-config';
import { InsightCardShell } from './InsightCardShell';
import { InsightEmptyState } from './InsightEmptyState';
import { formatPricePsf } from '@/lib/utils/format-indian';
import { cn } from '@/components/ui/Button';

interface MicromarketComparisonCardProps {
  data: MicromarketComparisonResponse;
  isLoading?: boolean;
  cardConfig?: InsightsCardConfig;
  onExploreMicromarkets?: () => void;
}

export function MicromarketComparisonCard({
  data,
  isLoading = false,
  cardConfig,
  onExploreMicromarkets,
}: MicromarketComparisonCardProps) {
  return (
    <InsightCardShell
      title="Micromarket Comparison"
      localityName={data.localityName}
      pastelClassName="bg-[#FEF7E8]"
      accentIconClassName="text-warning"
      icon={<Compass className="w-4 h-4 text-warning" />}
      iconAriaLabel={`Explore sub-localities in ${data.localityName}`}
      onIconClick={onExploreMicromarkets}
      insight={data.insight}
      sourceLabel={`Source: ${data.sourceLabel}`}
      periodLabel={data.periodLabel}
      isSample={data.isSample}
      isLoading={isLoading}
      cardConfig={cardConfig}
    >
      {!data.hasEnoughData ? (
        <InsightEmptyState description={`No sub-locality registration or Ready Reckoner benchmarks found for ${data.localityName}.`} />
      ) : (
        <ul className="space-y-3 overflow-y-auto max-h-[210px] pr-1" aria-label={`Sub-localities in ${data.localityName}`}>
          {data.items.map((item) => {
            const isIgr = item.source === 'IGR Registered';
            return (
              <li key={item.slug} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs font-semibold text-ink truncate">
                      {item.name}
                    </span>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                        isIgr
                          ? 'bg-success-light text-success'
                          : 'bg-warning-light text-warning'
                      )}
                    >
                      {item.source}
                    </span>
                  </div>
                  <span className="text-xs font-bold font-heading text-ink shrink-0">
                    {formatPricePsf(item.avgRatePsf, false)}
                  </span>
                </div>

                <div
                  className="h-2 w-full rounded-full bg-surface border border-border/60 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={item.avgRatePsf}
                  aria-valuemin={0}
                  aria-valuemax={data.maxRatePsf}
                  aria-label={`${item.name}: ${formatPricePsf(item.avgRatePsf, false)}`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-brand-h transition-all duration-300"
                    style={{ width: `${item.progressPct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </InsightCardShell>
  );
}
