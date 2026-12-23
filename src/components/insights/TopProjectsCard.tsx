'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Building2 } from 'lucide-react';
import type { TopProjectsResponse } from '@/types/price-insights';
import type { InsightsCardConfig } from '@/lib/utils/insights-config';
import type { ProjectStatusType } from '@/lib/utils/insights-ranking';
import { InsightCardShell } from './InsightCardShell';
import { InsightEmptyState } from './InsightEmptyState';
import { formatIndianPriceRange } from '@/lib/utils/format-indian';

interface TopProjectsCardProps {
  data: TopProjectsResponse;
  isLoading?: boolean;
  cardConfig?: InsightsCardConfig;
  onExploreProjects?: () => void;
}

const STATUS_META: Record<ProjectStatusType, { label: string; dotClass: string }> = {
  new_launch: { label: 'New Launch', dotClass: 'bg-emerald-500' },
  under_construction: { label: 'Under Construction', dotClass: 'bg-amber-500' },
  ready_to_move: { label: 'Ready to Move', dotClass: 'bg-blue-500' },
};

export function TopProjectsCard({
  data,
  isLoading = false,
  cardConfig,
  onExploreProjects,
}: TopProjectsCardProps) {
  const visibleProjects = data.projects.slice(0, 4);

  return (
    <InsightCardShell
      title="Top Projects"
      localityName={data.localityName}
      pastelClassName="bg-[#FDF1F0]"
      accentIconClassName="text-brand-orange"
      icon={<Building2 className="w-4 h-4 text-brand-orange" />}
      iconAriaLabel={`Explore residential projects in ${data.localityName}`}
      onIconClick={onExploreProjects}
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
          <span>View More</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      }
    >
      {!data.hasEnoughData ? (
        <InsightEmptyState
          description={`No published residential projects listed in ${data.localityName} yet.`}
        />
      ) : (
        <div className="space-y-2.5">
          {/* Status Dot Legend */}
          <div
            className="flex items-center flex-wrap gap-x-3 gap-y-1 text-[10px] font-medium text-body"
            aria-label="Project status legend"
          >
            {(['new_launch', 'under_construction', 'ready_to_move'] as const).map((statusKey) => (
              <span key={statusKey} className="inline-flex items-center gap-1">
                <span
                  className={`w-2 h-2 rounded-full ${STATUS_META[statusKey].dotClass}`}
                  aria-hidden="true"
                />
                <span>{STATUS_META[statusKey].label}</span>
              </span>
            ))}
          </div>

          <ul
            className="space-y-2 overflow-y-auto max-h-[156px] pr-1"
            aria-label={`Top projects in ${data.localityName}`}
          >
            {visibleProjects.map((proj) => {
              const meta = STATUS_META[proj.status] ?? STATUS_META.under_construction;
              return (
                <li
                  key={proj.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-border/70 bg-surface/50 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${meta.dotClass}`}
                        title={meta.label}
                        aria-label={meta.label}
                      />
                      <p className="text-xs font-semibold text-ink truncate">{proj.name}</p>
                    </div>
                    <p className="text-[11px] text-muted truncate pl-3.5">
                      {proj.localityName}
                      {proj.reraNo ? ` · RERA: ${proj.reraNo}` : ''}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold font-heading text-ink shrink-0 text-right">
                    {formatIndianPriceRange(proj.minPrice, proj.maxPrice)}
                  </span>
                </li>
              );
            })}
          </ul>

          <table className="sr-only">
            <caption>Top projects in {data.localityName}</caption>
            <thead>
              <tr>
                <th>Project</th>
                <th>Locality</th>
                <th>Status</th>
                <th>RERA Number</th>
                <th>Price Range</th>
              </tr>
            </thead>
            <tbody>
              {data.projects.map((proj) => {
                const meta = STATUS_META[proj.status] ?? STATUS_META.under_construction;
                return (
                  <tr key={proj.id}>
                    <td>{proj.name}</td>
                    <td>{proj.localityName}</td>
                    <td>{meta.label}</td>
                    <td>{proj.reraNo || 'N/A'}</td>
                    <td>{formatIndianPriceRange(proj.minPrice, proj.maxPrice)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </InsightCardShell>
  );
}
