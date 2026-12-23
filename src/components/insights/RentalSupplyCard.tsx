'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, KeyRound } from 'lucide-react';
import type { RentalSupplyResponse } from '@/types/price-insights';
import type { InsightsCardConfig } from '@/lib/utils/insights-config';
import { InsightCardShell } from './InsightCardShell';
import { InsightEmptyState } from './InsightEmptyState';

interface RentalSupplyCardProps {
  data: RentalSupplyResponse;
  isLoading?: boolean;
  cardConfig?: InsightsCardConfig;
  onExploreRentals?: () => void;
}

export function RentalSupplyCard({
  data,
  isLoading = false,
  cardConfig,
  onExploreRentals,
}: RentalSupplyCardProps) {
  return (
    <InsightCardShell
      title="Rental Supply"
      localityName={data.localityName}
      pastelClassName="bg-[#EFF6FF]"
      accentIconClassName="text-blue-600"
      icon={<KeyRound className="w-4 h-4 text-blue-600" />}
      iconAriaLabel={`Browse rental listings in ${data.localityName}`}
      onIconClick={onExploreRentals}
      insight={data.insight}
      sourceLabel={`Source: ${data.sourceLabel}`}
      periodLabel={data.periodLabel}
      isSample={data.isSample}
      isLoading={isLoading}
      cardConfig={cardConfig}
      footerAction={
        <Link
          href={data.viewMoreHref}
          className="inline-flex items-center justify-center gap-1.5 w-full rounded-full border border-border bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-ink hover:text-white transition-colors"
        >
          <span>View More Rentals</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      }
    >
      {!data.hasEnoughData ? (
        <InsightEmptyState
          description={
            data.totalListings === 0
              ? `No published rental listings found in ${data.localityName} yet.`
              : `Only ${data.totalListings} published rental listing${data.totalListings === 1 ? '' : 's'} in ${data.localityName}; at least 5 are needed for median rents.`
          }
        />
      ) : (
        <div className="overflow-y-auto max-h-[175px]">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted">
                <th className="py-1.5 text-left font-semibold">Config</th>
                <th className="py-1.5 text-center font-semibold">Supply</th>
                <th className="py-1.5 text-right font-semibold">Median / mo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data.rows.map((row) => (
                <tr key={row.configuration} className="hover:bg-surface/60">
                  <td className="py-2 font-semibold text-ink">{row.configuration}</td>
                  <td className="py-2 text-center text-body">{row.listingCount}</td>
                  <td className="py-2 text-right font-bold font-heading text-ink">
                    ₹{row.medianMonthlyRent.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </InsightCardShell>
  );
}
