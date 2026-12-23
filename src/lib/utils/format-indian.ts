/**
 * Indian currency & real-estate rate formatting utilities.
 * Examples:
 *   formatIndianMoney(23450000000) -> "₹2,345 Cr"
 *   formatIndianMoney(50500000)    -> "₹5.05 Cr"
 *   formatIndianMoney(12000000)    -> "₹1.2 Cr"
 *   formatIndianMoney(6800000)     -> "₹68 L"
 *   formatIndianMoney(3880000)     -> "₹38.8 L"
 *   formatIndianMoney(24500)       -> "₹24,500"
 *   formatPricePsf(38800)          -> "₹38.8K/sq.ft"
 */

export function formatIndianMoney(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '₹0';

  if (amount >= 10_000_000) {
    const cr = Math.round((amount / 10_000_000) * 100) / 100;
    const formatted = cr.toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    return `₹${formatted} Cr`;
  }

  if (amount >= 100_000) {
    const lakhs = Math.round((amount / 100_000) * 100) / 100;
    const formatted = lakhs.toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    return `₹${formatted} L`;
  }

  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatIndianPriceRange(
  minPrice: number | null | undefined,
  maxPrice: number | null | undefined
): string {
  const hasMin = typeof minPrice === 'number' && Number.isFinite(minPrice) && minPrice > 0;
  const hasMax = typeof maxPrice === 'number' && Number.isFinite(maxPrice) && maxPrice > 0;

  if (hasMin && hasMax) {
    if (Math.round(minPrice) === Math.round(maxPrice)) {
      return formatIndianMoney(minPrice);
    }
    return `${formatIndianMoney(minPrice)} – ${formatIndianMoney(maxPrice)}`;
  }
  if (hasMin) return `From ${formatIndianMoney(minPrice)}`;
  if (hasMax) return `Up to ${formatIndianMoney(maxPrice)}`;
  return 'Price on request';
}

export function formatPricePsf(psf: number, compact = true): string {
  if (!Number.isFinite(psf) || psf <= 0) return '₹0/sq.ft';

  if (compact && psf >= 1000) {
    const k = psf / 1000;
    const formatted = Number.isInteger(k) ? k.toString() : k.toFixed(1).replace(/\.0$/, '');
    return `₹${formatted}K/sq.ft`;
  }

  return `₹${Math.round(psf).toLocaleString('en-IN')}/sq.ft`;
}

export function formatPricePsfAxisTick(psf: number): string {
  if (!Number.isFinite(psf) || psf <= 0) return '₹0';
  if (psf >= 1000) {
    const k = psf / 1000;
    return `₹${Number.isInteger(k) ? k : k.toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `₹${Math.round(psf)}`;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatPeriodRange(startIso: string, endIso: string): string {
  const start = new Date(`${startIso}T00:00:00Z`);
  const end = new Date(`${endIso}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startIso} – ${endIso}`;
  }
  const sLabel = `${SHORT_MONTHS[start.getUTCMonth()]} ${start.getUTCFullYear()}`;
  const eLabel = `${SHORT_MONTHS[end.getUTCMonth()]} ${end.getUTCFullYear()}`;
  return `${sLabel}–${eLabel}`;
}
