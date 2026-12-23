'use client';

import * as React from 'react';
import { FileCheck2, IndianRupee, Landmark, ScrollText } from 'lucide-react';
import type { GovtRegistrationsResponse } from '@/types/price-insights';
import type { InsightsCardConfig } from '@/lib/utils/insights-config';
import { InsightCardShell } from './InsightCardShell';
import { InsightEmptyState } from './InsightEmptyState';
import { formatIndianMoney, formatPricePsf } from '@/lib/utils/format-indian';

interface GovtRegistrationsCardProps {
  data: GovtRegistrationsResponse;
  isLoading?: boolean;
  cardConfig?: InsightsCardConfig;
  onExploreRegistrations?: () => void;
}

export function GovtRegistrationsCard({
  data,
  isLoading = false,
  cardConfig,
  onExploreRegistrations,
}: GovtRegistrationsCardProps) {
  return (
    <InsightCardShell
      title="Govt. Registrations"
      localityName={data.localityName}
      pastelClassName="bg-[#EEF9F2]"
      accentIconClassName="text-success"
      icon={<FileCheck2 className="w-4 h-4 text-success" />}
      iconAriaLabel={`View registration details for ${data.localityName}`}
      onIconClick={onExploreRegistrations}
      insight={data.insight}
      sourceLabel={`Source: ${data.sourceLabel}`}
      periodLabel={data.periodLabel}
      isSample={data.isSample}
      isLoading={isLoading}
      cardConfig={cardConfig}
    >
      {!data.hasEnoughData ? (
        <InsightEmptyState description={`No IGR Maharashtra registration records imported for ${data.localityName} yet.`} />
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between rounded-xl border border-border/80 bg-surface/60 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-success-light/80 text-success flex items-center justify-center shrink-0">
                <ScrollText className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink">Sales Transactions</p>
                <p className="text-[11px] text-muted truncate">
                  {data.childLocalitiesCount > 1
                    ? `Across ${data.childLocalitiesCount} micro-markets`
                    : 'Registered sale deeds'}
                </p>
              </div>
            </div>
            <p className="text-base font-extrabold font-heading text-ink shrink-0">
              {data.transactions.toLocaleString('en-IN')}
            </p>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border/80 bg-surface/60 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-success-light/80 text-success flex items-center justify-center shrink-0">
                <Landmark className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink">Gross Sales Value</p>
                <p className="text-[11px] text-muted truncate">Total agreement consideration</p>
              </div>
            </div>
            <p className="text-base font-extrabold font-heading text-ink shrink-0">
              {formatIndianMoney(data.grossValue)}
            </p>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border/80 bg-surface/60 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-success-light/80 text-success flex items-center justify-center shrink-0">
                <IndianRupee className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink">Registered Rate</p>
                <p className="text-[11px] text-muted truncate">Agreement / built-up basis</p>
              </div>
            </div>
            <p className="text-base font-extrabold font-heading text-success shrink-0">
              {formatPricePsf(data.avgRatePsf, false)}
            </p>
          </div>
        </div>
      )}
    </InsightCardShell>
  );
}
