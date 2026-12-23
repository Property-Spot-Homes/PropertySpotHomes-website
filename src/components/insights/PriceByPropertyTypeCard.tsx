'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Home } from 'lucide-react';
import type { PriceByPropertyTypeResponse } from '@/types/price-insights';
import type { InsightsCardConfig } from '@/lib/utils/insights-config';
import { InsightCardShell } from './InsightCardShell';
import { InsightEmptyState } from './InsightEmptyState';
import { useInView } from './useInView';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatIndianMoney } from '@/lib/utils/format-indian';

interface PriceByPropertyTypeCardProps {
  data: PriceByPropertyTypeResponse;
  isLoading?: boolean;
  cardConfig?: InsightsCardConfig;
  onExploreAll?: () => void;
}

export function PriceByPropertyTypeCard({
  data,
  isLoading = false,
  cardConfig,
  onExploreAll,
}: PriceByPropertyTypeCardProps) {
  const [containerRef, isVisible] = useInView('200px');

  return (
    <div ref={containerRef} className="h-full">
      <InsightCardShell
        title="Price by Property Type"
        localityName={data.localityName}
        pastelClassName="bg-[#F0FAF6]"
        accentIconClassName="text-emerald-700"
        icon={<Home className="w-4 h-4 text-emerald-700" />}
        iconAriaLabel={`Browse properties in ${data.localityName}`}
        onIconClick={onExploreAll}
        insight={data.insight}
        sourceLabel={`Source: ${data.sourceLabel}`}
        periodLabel={data.periodLabel}
        isSample={data.isSample}
        isLoading={isLoading}
        cardConfig={cardConfig}
      >
        {!isVisible ? (
          <div className="space-y-2.5">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : !data.hasEnoughData ? (
          <InsightEmptyState
            description={`No published sale listings found across property types in ${data.localityName} yet.`}
          />
        ) : (
          <>
            <ul
              className="space-y-2.5 overflow-y-auto max-h-[218px] pr-1"
              aria-label={`Price by property type in ${data.localityName}`}
            >
              {data.rows.map((row) => (
                <li
                  key={row.id}
                  className="rounded-xl border border-border/80 bg-surface/60 px-3 py-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink truncate">
                      {row.displayName}
                    </span>
                    <Link
                      href={row.viewPropertiesHref}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-orange hover:text-[#CF5033] shrink-0"
                    >
                      <span>View Properties</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </Link>
                  </div>

                  {row.displayMode === 'single' ? (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-body">
                        Listed at{' '}
                        <strong className="font-bold text-ink">
                          {formatIndianMoney(row.min)}
                        </strong>
                      </span>
                      <span className="text-[11px] text-muted">1 available property</span>
                    </div>
                  ) : row.displayMode === 'range_only' ? (
                    <div className="space-y-1">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="block text-[10px] text-muted uppercase tracking-wider">
                            Starting from
                          </span>
                          <span className="font-bold text-ink">{formatIndianMoney(row.min)}</span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] text-muted uppercase tracking-wider">
                            Up to
                          </span>
                          <span className="font-bold text-ink">{formatIndianMoney(row.max)}</span>
                        </div>
                      </div>
                      <p className="text-[11px] text-muted">Based on {row.count} listings</p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="grid grid-cols-3 gap-1.5 text-xs">
                        <div>
                          <span className="block text-[10px] text-muted uppercase tracking-wider">
                            Starting from
                          </span>
                          <span className="font-bold text-ink">{formatIndianMoney(row.min)}</span>
                        </div>
                        <div className="text-center">
                          <span className="block text-[10px] text-muted uppercase tracking-wider">
                            Average
                          </span>
                          <span className="font-bold text-brand-orange">
                            {formatIndianMoney(row.avg)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] text-muted uppercase tracking-wider">
                            Up to
                          </span>
                          <span className="font-bold text-ink">{formatIndianMoney(row.max)}</span>
                        </div>
                      </div>
                      <p className="text-[11px] text-muted">Based on {row.count} listings</p>
                    </div>
                  )}
                </li>
              ))}
            </ul>

            <table className="sr-only">
              <caption>Price by property type in {data.localityName}</caption>
              <thead>
                <tr>
                  <th>Property Type</th>
                  <th>Listings</th>
                  <th>Starting From</th>
                  <th>Average</th>
                  <th>Up To</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.displayName}</td>
                    <td>{row.count}</td>
                    <td>{formatIndianMoney(row.min)}</td>
                    <td>{row.displayMode === 'full' ? formatIndianMoney(row.avg) : 'N/A'}</td>
                    <td>{row.displayMode !== 'single' ? formatIndianMoney(row.max) : 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </InsightCardShell>
    </div>
  );
}
