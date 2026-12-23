'use client';

import React from 'react';
import { useAuthSession } from '@/components/auth/AuthModalProvider';
import { SavePropertyButton } from '@/components/property/SavePropertyButton';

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
  const { isLoggedIn } = useAuthSession();

  if (isLoggedIn !== true) {
    return null;
  }

  const perSqft =
    carpetAreaSqft > 0 && price > 0
      ? Math.round(price / carpetAreaSqft).toLocaleString('en-IN')
      : null;

  return (
    <div className="bg-white p-4 rounded-xl border border-border shadow-sm flex flex-col md:items-end justify-center shrink-0 gap-3">
      <span className="text-[11px] uppercase tracking-wider text-muted font-semibold">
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
      <SavePropertyButton propertyId={propertyId} />
    </div>
  );
}
