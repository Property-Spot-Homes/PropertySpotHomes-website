'use client';

import React from 'react';
import { FileText } from 'lucide-react';
import { useOptionalEnquiryGate } from '@/components/property/EnquiryGateModal';

interface GatedBrochureCardProps {
  brochureUrl?: string | null;
  title?: string;
  subtitle?: string;
}

export function GatedBrochureCard({
  brochureUrl,
  title = 'Official Project Brochure',
  subtitle = 'Download floor plans, specifications, and project details',
}: GatedBrochureCardProps) {
  const gate = useOptionalEnquiryGate();

  if (!brochureUrl) {
    return null;
  }

  const isUnlocked = Boolean(gate?.isUnlocked);

  return (
    <div className="bg-white rounded-2xl p-5 border border-border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 className="text-base font-bold text-ink">{title}</h2>
        <p className="text-xs text-muted mt-0.5">{subtitle}</p>
      </div>

      {isUnlocked || !gate ? (
        <a
          href={brochureUrl}
          target="_blank"
          rel="noopener noreferrer"
          download
          className="shrink-0 inline-flex min-h-[44px] items-center justify-center gap-2 bg-brand-orange text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-brand-orange/90 transition-colors"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Download Brochure PDF</span>
        </a>
      ) : (
        <button
          type="button"
          onClick={() => gate.openGate('brochure')}
          className="shrink-0 inline-flex min-h-[44px] items-center justify-center gap-2 bg-brand-orange text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-[#CF5033] transition-colors"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Download Brochure</span>
        </button>
      )}
    </div>
  );
}
