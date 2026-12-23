'use client';

import * as React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type { PriceTrendPoint } from '@/types/price-insights';
import { formatPricePsf, formatPricePsfAxisTick } from '@/lib/utils/format-indian';

interface PriceTrendChartProps {
  points: PriceTrendPoint[];
  localityName: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: PriceTrendPoint }>;
}

function CustomPriceTrendTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-xl border border-border bg-white/95 backdrop-blur-sm px-3 py-2 shadow-lg text-xs">
      <p className="font-bold font-heading text-ink mb-1">{point.quarterLabel}</p>
      <div className="space-y-0.5">
        <p className="text-body flex items-center justify-between gap-4">
          <span>Avg asking:</span>
          <span className="font-bold text-brand-orange">
            {formatPricePsf(point.avgPricePsf, false)}
          </span>
        </p>
        <p className="text-body flex items-center justify-between gap-4">
          <span>Median:</span>
          <span className="font-semibold text-ink">
            {formatPricePsf(point.medianPricePsf, false)}
          </span>
        </p>
        <p className="text-muted text-[11px] pt-0.5">
          {point.listingCount} active listing{point.listingCount === 1 ? '' : 's'}
        </p>
      </div>
    </div>
  );
}

export function PriceTrendChart({ points, localityName }: PriceTrendChartProps) {
  const prices = points.map((p) => p.avgPricePsf);
  const minVal = Math.min(...prices);
  const maxVal = Math.max(...prices);
  const pad = Math.max(200, Math.round((maxVal - minVal) * 0.25));

  return (
    <div className="w-full">
      <div
        className="w-full h-[175px]"
        role="img"
        aria-label={`Quarterly average asking price trend in ${localityName} from ${points[0]?.quarterLabel} to ${points[points.length - 1]?.quarterLabel}`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={points}
            margin={{ top: 10, right: 10, left: -12, bottom: 2 }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
            <XAxis
              dataKey="quarterLabel"
              tick={{ fontSize: 11, fill: '#6B7280' }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tickFormatter={formatPricePsfAxisTick}
              tick={{ fontSize: 11, fill: '#6B7280' }}
              axisLine={false}
              tickLine={false}
              width={54}
              domain={[Math.max(0, minVal - pad), maxVal + pad]}
            />
            <Tooltip content={<CustomPriceTrendTooltip />} />
            <Line
              type="monotone"
              dataKey="avgPricePsf"
              name="Average ₹/sq.ft"
              stroke="#E8603F"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#E8603F', stroke: '#FFFFFF', strokeWidth: 1.5 }}
              activeDot={{ r: 5.5, fill: '#8F4D96', stroke: '#FFFFFF', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Screen-reader accessible data table */}
      <table className="sr-only">
        <caption>Quarterly asking price trend in {localityName}</caption>
        <thead>
          <tr>
            <th>Quarter</th>
            <th>Average Price per sq.ft</th>
            <th>Median Price per sq.ft</th>
            <th>Listings</th>
          </tr>
        </thead>
        <tbody>
          {points.map((pt) => (
            <tr key={pt.quarter}>
              <td>{pt.quarterLabel}</td>
              <td>{formatPricePsf(pt.avgPricePsf, false)}</td>
              <td>{formatPricePsf(pt.medianPricePsf, false)}</td>
              <td>{pt.listingCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
