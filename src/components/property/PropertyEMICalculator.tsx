'use client';

import { Calculator } from 'lucide-react';
import { EmiCalculatorBody } from '@/components/property/EmiCalculatorBody';
import { formatInrCurrency } from '@/lib/utils/emi';

interface PropertyEMICalculatorProps {
  propertyPrice: number; // in INR
}

export function PropertyEMICalculator({ propertyPrice }: PropertyEMICalculatorProps) {
  return (
    <div className="bg-white rounded-2xl p-5 sm:p-8 border border-border shadow-sm space-y-5">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-orange mb-1">
          <Calculator className="h-4 w-4" aria-hidden="true" />
          <span>Home Loan EMI Calculator</span>
        </div>
        <p className="text-xs text-muted">
          Pre-filled from property price of{' '}
          <span className="font-semibold text-ink">{formatInrCurrency(propertyPrice)}</span> — customize any field below.
        </p>
      </div>

      <EmiCalculatorBody idPrefix="prop-emi" propertyPrice={propertyPrice} compact />
    </div>
  );
}
