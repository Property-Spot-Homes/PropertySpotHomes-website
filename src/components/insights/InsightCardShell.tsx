'use client';

import * as React from 'react';
import { Lightbulb } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/components/ui/Button';
import {
  formatInsightsTemplate,
  resolveTintClass,
  type InsightsCardConfig,
} from '@/lib/utils/insights-config';

export interface InsightCardShellProps {
  title: string;
  localityName: string;
  pastelClassName: string;
  accentIconClassName?: string;
  icon: React.ReactNode;
  iconAriaLabel: string;
  onIconClick?: () => void;
  insight: string;
  sourceLabel: string;
  periodLabel: string;
  isSample?: boolean;
  isLoading?: boolean;
  cardConfig?: InsightsCardConfig;
  footerAction?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function InsightCardShell({
  title,
  localityName,
  pastelClassName,
  accentIconClassName = 'text-brand-orange',
  icon,
  iconAriaLabel,
  onIconClick,
  insight,
  sourceLabel,
  periodLabel,
  isSample = false,
  isLoading = false,
  cardConfig,
  footerAction,
  children,
  className,
}: InsightCardShellProps) {
  const effectiveTitle = cardConfig?.title || title;
  const effectiveSubtitle = cardConfig
    ? formatInsightsTemplate(cardConfig.subtitleTemplate, localityName)
    : `in ${localityName}`;
  const effectivePastel = cardConfig
    ? resolveTintClass(cardConfig.tintKey)
    : pastelClassName;
  const showCallout = cardConfig ? cardConfig.showInsightCallout : true;
  const footerNote = cardConfig?.footerNote?.trim() || null;

  if (isLoading) {
    return <InsightCardSkeleton pastelClassName={effectivePastel} className={className} />;
  }

  return (
    <article
      className={cn(
        'rounded-2xl border border-border bg-white shadow-card flex flex-col overflow-hidden h-[460px] transition-shadow duration-200 hover:shadow-lg',
        className
      )}
    >
      {/* Pastel-tinted Top Area (fixed height header alignment across all cards) */}
      <div className={cn('p-5 pb-4 border-b border-black/[0.05] shrink-0', effectivePastel)}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold font-heading text-ink leading-snug truncate">
              {effectiveTitle}
            </h3>
            <p className="text-xs font-medium text-body mt-0.5 truncate">
              {effectiveSubtitle}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isSample ? (
              <span className="inline-flex items-center rounded-full bg-warning-light text-warning border border-warning/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0">
                Sample data
              </span>
            ) : null}
            <button
              type="button"
              onClick={onIconClick}
              aria-label={iconAriaLabel}
              className="w-9 h-9 shrink-0 rounded-full bg-white/90 border border-black/5 shadow-sm flex items-center justify-center text-ink hover:bg-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/40"
            >
              {icon}
            </button>
          </div>
        </div>

        {/* Lightbulb Insight Callout */}
        {showCallout ? (
          <div className="mt-3.5 rounded-xl bg-white/85 backdrop-blur-sm border border-black/[0.06] px-3 py-2.5 flex items-start gap-2.5 min-h-[54px]">
            <Lightbulb className={cn('w-4 h-4 shrink-0 mt-0.5', accentIconClassName)} aria-hidden="true" />
            <p
              className="text-xs leading-relaxed text-ink/90 line-clamp-2"
              title={insight}
            >
              {insight}
            </p>
          </div>
        ) : null}
      </div>

      {/* Card Body */}
      <div className="flex-1 p-5 pt-4 flex flex-col justify-between min-h-0">
        <div className="flex-1 min-h-0 flex flex-col justify-center">
          {children}
        </div>

        {footerAction ? <div className="pt-3 shrink-0">{footerAction}</div> : null}

        {footerNote ? (
          <p className="pt-2 text-[11px] text-body/90 truncate shrink-0" title={footerNote}>
            {footerNote}
          </p>
        ) : null}

        {/* Source & Period Attribution (wraps up to 2 lines cleanly with tooltip) */}
        <div className="pt-2.5 mt-3 border-t border-border/70 flex items-start justify-between gap-3 text-[11px] text-muted shrink-0 min-h-[34px]">
          <span className="line-clamp-2 leading-snug" title={sourceLabel}>
            {sourceLabel}
          </span>
          <span className="shrink-0 font-medium text-body/80 whitespace-nowrap leading-snug">
            {periodLabel}
          </span>
        </div>
      </div>
    </article>
  );
}

export function InsightCardSkeleton({
  pastelClassName = 'bg-[#FDF2EE]',
  className,
}: {
  pastelClassName?: string;
  className?: string;
}) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading market insight card"
      className={cn(
        'rounded-2xl border border-border bg-white shadow-card flex flex-col overflow-hidden h-[460px]',
        className
      )}
    >
      <div className={cn('p-5 pb-4 border-b border-black/[0.05] shrink-0', pastelClassName)}>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3.5 w-24" />
          </div>
          <Skeleton className="w-9 h-9 rounded-full shrink-0" />
        </div>
        <div className="mt-3.5 rounded-xl bg-white/80 border border-black/[0.05] px-3 py-2.5 min-h-[54px] flex flex-col justify-center gap-1.5">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </div>

      <div className="flex-1 p-5 pt-4 flex flex-col justify-between">
        <div className="space-y-3 my-auto">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-28" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="h-[170px] w-full rounded-xl" />
        </div>

        <div className="pt-2.5 mt-3 border-t border-border/70 flex items-center justify-between min-h-[34px]">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
    </div>
  );
}
