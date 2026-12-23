export type TenureUnit = 'years' | 'months';

export interface EmiCalculationResult {
  emi: number;
  principal: number;
  totalInterest: number;
  totalPayment: number;
}

export function calculateMonthlyEmi(params: {
  principal: number;
  annualRatePct: number;
  tenureMonths: number;
}): EmiCalculationResult {
  const principal = Math.max(0, Math.round(Number.isFinite(params.principal) ? params.principal : 0));
  const months = Math.max(0, Math.round(Number.isFinite(params.tenureMonths) ? params.tenureMonths : 0));
  const annualRate = Math.max(0, Number.isFinite(params.annualRatePct) ? params.annualRatePct : 0);

  if (principal <= 0 || months <= 0) {
    return { emi: 0, principal: 0, totalInterest: 0, totalPayment: 0 };
  }

  if (annualRate === 0) {
    const emi = Math.round(principal / months);
    const totalPayment = emi * months;
    return {
      emi,
      principal,
      totalInterest: Math.max(0, totalPayment - principal),
      totalPayment,
    };
  }

  const r = annualRate / 12 / 100;
  const factor = Math.pow(1 + r, months);
  const rawEmi = (principal * r * factor) / (factor - 1);
  if (!Number.isFinite(rawEmi)) {
    return { emi: 0, principal: 0, totalInterest: 0, totalPayment: 0 };
  }

  const totalPayment = Math.round(rawEmi * months);
  const emi = Math.round(rawEmi);
  const totalInterest = Math.max(0, totalPayment - principal);

  return {
    emi,
    principal,
    totalInterest,
    totalPayment,
  };
}

export function convertTenureValue(
  value: number,
  fromUnit: TenureUnit,
  toUnit: TenureUnit
): number {
  if (!Number.isFinite(value) || value <= 0) return toUnit === 'years' ? 1 : 12;
  if (fromUnit === toUnit) return Math.round(value);
  if (fromUnit === 'years' && toUnit === 'months') {
    return Math.max(1, Math.round(value * 12));
  }
  return Math.max(1, Math.round(value / 12));
}

export function formatInrCurrency(val: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.max(0, Math.round(Number.isFinite(val) ? val : 0)));
}
