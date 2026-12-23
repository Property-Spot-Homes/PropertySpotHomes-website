'use client';

import React, { useState, useRef } from 'react';
import { X, MapPin, PlusCircle } from 'lucide-react';
import { cn } from '@/components/ui/Button';
import {
  GROWTH_DATA,
  GROWTH_METRICS,
  GROWTH_SECTION_SUBTITLE,
  formatGrowthNumber,
  getAddedLocationsForRow,
  getGrowthMetricHeadline,
  type GrowthMetricKey,
  type GrowthYearRow,
} from '@/lib/data/growth';

export interface SalesPerformanceProps {
  title?: string;
  subtitle?: string;
  rows?: readonly GrowthYearRow[];
}

export function SalesPerformance({
  title = 'Sales Performance & Growth',
  subtitle = GROWTH_SECTION_SUBTITLE,
  rows = GROWTH_DATA,
}: SalesPerformanceProps) {
  const [selectedMetricKey, setSelectedMetricKey] = useState<GrowthMetricKey>(
    GROWTH_METRICS[0].key
  );
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const activeMetric =
    GROWTH_METRICS.find((m) => m.key === selectedMetricKey) ?? GROWTH_METRICS[0];
  const headline = getGrowthMetricHeadline(rows, activeMetric);
  const maxMetricValue = Math.max(
    ...rows.map((row) => row[activeMetric.key]),
    1
  );

  const activeDetailIndex = hoveredIndex ?? focusedIndex ?? selectedIndex;
  const activeRow =
    activeDetailIndex !== null ? rows[activeDetailIndex] ?? null : null;
  const addedLocations =
    activeDetailIndex !== null
      ? getAddedLocationsForRow(rows, activeDetailIndex)
      : [];

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIndex = (index + 1) % GROWTH_METRICS.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + GROWTH_METRICS.length) % GROWTH_METRICS.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = GROWTH_METRICS.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const nextMetric = GROWTH_METRICS[nextIndex];
      setSelectedMetricKey(nextMetric.key);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <section className="py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold text-ink font-heading mb-4">
            {title}
          </h2>
          <p className="text-lg text-body max-w-2xl mx-auto">{subtitle}</p>
        </div>

        <div
          className="bg-surface rounded-3xl p-6 sm:p-10 border border-border shadow-sm"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          {/* Headline & Legend */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 gap-4">
            <div>
              <p className="text-sm font-bold text-muted uppercase tracking-wider mb-1">
                {headline.periodLabel}
              </p>
              <h3 className="text-4xl font-extrabold text-ink tabular-nums">
                {formatGrowthNumber(headline.value)}
              </h3>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-body font-medium">
                <div className="w-3 h-3 bg-brand-orange rounded-full" />
                <span>{activeMetric.label}</span>
              </div>
            </div>
          </div>

          {/* Metric Switcher Tabs */}
          <div
            role="tablist"
            aria-label="Growth metrics"
            className="flex flex-wrap gap-2 mb-8"
          >
            {GROWTH_METRICS.map((metric, idx) => {
              const isSelected = metric.key === activeMetric.key;
              return (
                <button
                  key={metric.key}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`growth-tab-${metric.key}`}
                  aria-selected={isSelected}
                  aria-controls="growth-chart-panel"
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setSelectedMetricKey(metric.key)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={cn(
                    'min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2',
                    isSelected
                      ? 'bg-brand-orange text-white shadow-sm'
                      : 'bg-white text-body border border-border hover:border-brand-orange/50 hover:text-ink'
                  )}
                >
                  {metric.label}
                </button>
              );
            })}
          </div>

          {/* Interactive Bar Chart */}
          <div
            role="tabpanel"
            id="growth-chart-panel"
            aria-labelledby={`growth-tab-${activeMetric.key}`}
            className="h-64 sm:h-80 w-full min-w-0 flex items-end justify-between gap-1 sm:gap-4 mt-4 pt-6 border-t border-border relative"
          >
            {/* Y-axis grid lines (decorative) */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-12 pt-6 opacity-30">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="w-full border-t border-dashed border-muted"
                />
              ))}
            </div>

            {rows.map((row, idx) => {
              const metricValue = row[activeMetric.key];
              const heightPercent = (metricValue / maxMetricValue) * 100;
              const isActive = activeDetailIndex === idx;
              const barAriaLabel = `${row.fy}${row.current ? ' (Current)' : ''}, ${activeMetric.label}: ${formatGrowthNumber(metricValue)}`;

              return (
                <button
                  key={row.fy}
                  type="button"
                  aria-label={barAriaLabel}
                  aria-pressed={selectedIndex === idx}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onFocus={() => setFocusedIndex(idx)}
                  onBlur={() =>
                    setFocusedIndex((prev) => (prev === idx ? null : prev))
                  }
                  onClick={() =>
                    setSelectedIndex((prev) => (prev === idx ? null : idx))
                  }
                  className="flex flex-col items-center flex-1 h-full justify-end group z-10 relative focus:outline-none rounded-lg focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 cursor-pointer"
                >
                  {/* Bar Track */}
                  <div className="flex-1 w-full flex items-end justify-center">
                    <div
                      className={cn(
                        'w-full max-w-[60px] rounded-t-md transition-all duration-500 ease-out motion-reduce:transition-none',
                        isActive
                          ? 'bg-brand-orange ring-2 ring-brand-orange/30 ring-offset-2'
                          : 'bg-brand-orange/80 group-hover:bg-brand-orange'
                      )}
                      style={{
                        height: `${heightPercent}%`,
                        minHeight: '4px',
                      }}
                    />
                  </div>

                  {/* X-axis Label + Current Tag */}
                  <div className="mt-3 min-h-[2.75rem] flex flex-col items-center justify-start gap-1 shrink-0 max-w-full">
                    <span className="text-[10px] sm:text-sm font-bold text-ink leading-tight text-center">
                      {row.fy}
                    </span>
                    {row.current && (
                      <span className="inline-block px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wide rounded-full bg-brand-orange/10 text-brand-orange leading-none">
                        Current
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail Panel */}
          <div className="mt-6 pt-6 border-t border-border" aria-live="polite">
            {activeRow ? (
              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-border shadow-sm">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h4 className="text-lg font-bold text-ink font-heading">
                      {activeRow.fy}
                    </h4>
                    {activeRow.current && (
                      <span className="inline-block px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide rounded-full bg-brand-orange/10 text-brand-orange">
                        Current
                      </span>
                    )}
                  </div>
                  {selectedIndex !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedIndex(null);
                        setHoveredIndex(null);
                      }}
                      aria-label="Close year details"
                      className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-surface transition-colors motion-reduce:transition-none"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
                  <div className="bg-surface rounded-xl p-3 border border-border">
                    <dt className="text-xs font-semibold text-muted uppercase tracking-wider">
                      Sq.ft Sold
                    </dt>
                    <dd className="text-base sm:text-lg font-extrabold text-ink mt-1 tabular-nums">
                      {formatGrowthNumber(activeRow.sqftSold)}
                    </dd>
                  </div>
                  <div className="bg-surface rounded-xl p-3 border border-border">
                    <dt className="text-xs font-semibold text-muted uppercase tracking-wider">
                      No. of Employees
                    </dt>
                    <dd className="text-base sm:text-lg font-extrabold text-ink mt-1 tabular-nums">
                      {formatGrowthNumber(activeRow.employees)}
                    </dd>
                  </div>
                  <div className="bg-surface rounded-xl p-3 border border-border">
                    <dt className="text-xs font-semibold text-muted uppercase tracking-wider">
                      Sold Value (Cr)
                    </dt>
                    <dd className="text-base sm:text-lg font-extrabold text-ink mt-1 tabular-nums">
                      {formatGrowthNumber(activeRow.soldValueCr)}
                    </dd>
                  </div>
                  <div className="bg-surface rounded-xl p-3 border border-border">
                    <dt className="text-xs font-semibold text-muted uppercase tracking-wider">
                      No. of Properties Enrolled
                    </dt>
                    <dd className="text-base sm:text-lg font-extrabold text-ink mt-1 tabular-nums">
                      {formatGrowthNumber(activeRow.propertiesEnrolled)}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2 text-sm">
                  <div className="flex items-start gap-2 text-body">
                    <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                    <p>
                      <span className="font-semibold text-ink">
                        Location Served:
                      </span>{' '}
                      {activeRow.locationsServed.join(', ')}
                    </p>
                  </div>
                  {addedLocations.length > 0 && (
                    <div className="flex items-start gap-2 text-body">
                      <PlusCircle className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                      <p>
                        <span className="font-semibold text-ink">
                          Added this year:
                        </span>{' '}
                        {addedLocations.join(', ')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted text-center">
                Hover, tap, or focus any bar to inspect Location Served and exact figures for that financial year.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
