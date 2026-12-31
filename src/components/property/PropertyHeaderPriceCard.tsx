'use client';

import React from 'react';
import { Calendar } from 'lucide-react';
import { SavePropertyButton } from '@/components/property/SavePropertyButton';
import { useOptionalEnquiryGate } from '@/components/property/EnquiryGateModal';

interface PropertyHeaderPriceCardProps {
  propertyId: string;
  priceDisplay: string;
  price: number;
  carpetAreaSqft: number;
}

export function PropertyHeaderPriceCard({
  propertyId,
  priceDisplay,
  price,
  carpetAreaSqft,
}: PropertyHeaderPriceCardProps) {
  const gate = useOptionalEnquiryGate();

  const perSqft =
    carpetAreaSqft > 0 && price > 0
      ? Math.round(price / carpetAreaSqft).toLocaleString('en-IN')
      : null;

  return (
    <div className="bg-white p-4 rounded-xl border border-border shadow-sm flex flex-col md:items-end justify-center shrink-0 gap-3">
      <div className="md:text-right">
        <span className="text-[11px] uppercase tracking-wider text-muted font-semibold block">
          Expected Price
        </span>
        <div className="text-3xl font-extrabold font-heading text-brand-orange">
          {priceDisplay}
        </div>
        {perSqft && (
          <div className="text-[11px] text-muted">
            ₹ {perSqft} / sq.ft carpet
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto md:justify-end">
        {gate && (
          <button
            type="button"
            onClick={() => gate.openGate('site_visit')}
            className="inline-flex min-h-[44px] flex-1 md:flex-initial items-center justify-center gap-1.5 rounded-xl bg-gradient-brand text-white px-4 py-2 text-xs sm:text-sm font-bold shadow-brand hover:opacity-95 transition-opacity whitespace-nowrap"
          >
            <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Contact for Site Visit</span>
          </button>
        )}
        <SavePropertyButton propertyId={propertyId} />
      </div>
    </div>
  );
}
