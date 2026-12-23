'use client';

import * as React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type { AskingPriceBucketResult } from '@/lib/utils/price-stats';

interface AskingPriceChartProps {
  buckets: AskingPriceBucketResult[];
  localityName: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: AskingPriceBucketResult }>;
}

function CustomAskingTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const bucket = payload[0].payload;

  return (
    <div className="rounded-xl border border-border bg-white/95 backdrop-blur-sm px-3 py-2 shadow-lg text-xs">
      <p className="font-bold font-heading text-ink mb-1">{bucket.rangeLabel}</p>
      <p className="text-body">
        <span className="font-bold text-brand-rose">{bucket.count}</span>{' '}
        listing{bucket.count === 1 ? '' : 's'} ({bucket.sharePct}%)
      </p>
      <p className="text-[11px] text-muted mt-0.5">Carpet area basis</p>
    </div>
  );
}

export function AskingPriceChart({ buckets, localityName }: AskingPriceChartProps) {
  return (
    <div className="w-full">
      <div
        className="w-full h-[175px]"
        role="img"
        aria-label={`Asking price per sq.ft carpet area histogram for ${localityName}`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={buckets}
            margin={{ top: 8, right: 6, left: -20, bottom: 2 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: '#6B7280' }}
              axisLine={false}
              tickLine={false}
              interval={0}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: '#6B7280' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomAskingTooltip />} cursor={{ fill: 'rgba(196, 88, 130, 0.08)' }} />
            <Bar
              dataKey="count"
              name="Active Listings"
              fill="#C45882"
              radius={[6, 6, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Screen-reader accessible data table */}
      <table className="sr-only">
        <caption>Asking price distribution (carpet area) in {localityName}</caption>
        <thead>
          <tr>
            <th>Price Range</th>
            <th>Listings</th>
            <th>Share</th>
          </tr>
        </thead>
        <tbody>
          {buckets.map((b) => (
            <tr key={b.key}>
              <td>{b.rangeLabel}</td>
              <td>{b.count}</td>
              <td>{b.sharePct}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
