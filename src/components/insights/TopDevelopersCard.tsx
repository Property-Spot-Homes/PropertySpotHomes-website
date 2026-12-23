'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, HardHat } from 'lucide-react';
import type { TopDevelopersResponse } from '@/types/price-insights';
import type { InsightsCardConfig } from '@/lib/utils/insights-config';
import { InsightCardShell } from './InsightCardShell';
import { InsightEmptyState } from './InsightEmptyState';
import { formatIndianPriceRange } from '@/lib/utils/format-indian';

interface TopDevelopersCardProps {
  data: TopDevelopersResponse;
  isLoading?: boolean;
  cardConfig?: InsightsCardConfig;
  onExploreDevelopers?: () => void;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

export function TopDevelopersCard({
  data,
  isLoading = false,
  cardConfig,
  onExploreDevelopers,
}: TopDevelopersCardProps) {
  const visibleDevelopers = data.developers.slice(0, 4);

  return (
    <InsightCardShell
      title="Top Developers"
      localityName={data.localityName}
      pastelClassName="bg-[#F3EFF8]"
      accentIconClassName="text-brand-purple"
      icon={<HardHat className="w-4 h-4 text-brand-purple" />}
      iconAriaLabel={`Explore properties by top developers in ${data.localityName}`}
      onIconClick={onExploreDevelopers}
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
          description={`No published developers have active projects in ${data.localityName} yet.`}
        />
      ) : (
        <>
          <ul
            className="space-y-2.5 overflow-y-auto max-h-[180px] pr-1"
            aria-label={`Top developers in ${data.localityName}`}
          >
            {visibleDevelopers.map((dev) => (
              <li
                key={dev.id}
                className="flex items-center justify-between gap-2.5 rounded-xl border border-border/70 bg-surface/50 px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg border border-border bg-white flex items-center justify-center overflow-hidden shrink-0">
                    {dev.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={dev.logoUrl}
                        alt={`${dev.name} logo`}
                        className="w-full h-full object-contain p-1"
                        loading="lazy"
                      />
                    ) : (
                      <span className="text-[11px] font-bold font-heading text-brand-purple">
                        {getInitials(dev.name)}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink truncate">{dev.name}</p>
                    <p className="text-[11px] text-muted truncate">
                      {dev.projectCount} project{dev.projectCount === 1 ? '' : 's'}
                      {dev.yearsExperience !== null ? ` · ${dev.yearsExperience} yrs exp.` : ''}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold font-heading text-ink shrink-0 text-right">
                  {formatIndianPriceRange(dev.minPrice, dev.maxPrice)}
                </span>
              </li>
            ))}
          </ul>

          <table className="sr-only">
            <caption>Top developers in {data.localityName}</caption>
            <thead>
              <tr>
                <th>Developer</th>
                <th>Projects</th>
                <th>Experience</th>
                <th>Price Range</th>
              </tr>
            </thead>
            <tbody>
              {data.developers.map((dev) => (
                <tr key={dev.id}>
                  <td>{dev.name}</td>
                  <td>{dev.projectCount}</td>
                  <td>{dev.yearsExperience !== null ? `${dev.yearsExperience} years` : 'N/A'}</td>
                  <td>{formatIndianPriceRange(dev.minPrice, dev.maxPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </InsightCardShell>
  );
}
