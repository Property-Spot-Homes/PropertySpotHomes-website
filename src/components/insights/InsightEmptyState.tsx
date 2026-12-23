'use client';

import * as React from 'react';
import { Info } from 'lucide-react';

interface InsightEmptyStateProps {
  title?: string;
  description: string;
  children?: React.ReactNode;
}

export function InsightEmptyState({
  title = 'Not enough data yet',
  description,
  children,
}: InsightEmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-surface/70 p-4 text-center space-y-2.5">
      <div className="w-9 h-9 rounded-full bg-white border border-border mx-auto flex items-center justify-center text-muted">
        <Info className="w-4 h-4" aria-hidden="true" />
      </div>
      <div>
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="text-xs text-body mt-0.5 leading-relaxed">{description}</p>
      </div>
      {children}
    </div>
  );
}
