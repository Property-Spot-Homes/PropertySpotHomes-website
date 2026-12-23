import { formatIndianMoney } from './format-indian.ts';

const BHK_RANK: Record<string, number> = {
  Studio: 0,
  '1 RK': 1,
  '1 BHK': 2,
  '2 BHK': 3,
  '3 BHK': 4,
  '4 BHK': 5,
  '4+ BHK': 6,
  Jodi: 7,
  Shop: 8,
  Commercial: 9,
  'Office Space': 10,
  Plot: 11,
};

export function sortConfigurationsBhk(configs: string[]): string[] {
  const unique = Array.from(
    new Set(configs.map((c) => c.trim()).filter(Boolean))
  );
  return unique.sort((a, b) => {
    const rankA = BHK_RANK[a] ?? 99;
    const rankB = BHK_RANK[b] ?? 99;
    if (rankA !== rankB) return rankA - rankB;
    return a.localeCompare(b);
  });
}

/**
 * Formats an array of configurations into a compact card label:
 * - ['2 BHK'] -> '2 BHK'
 * - ['2 BHK', '3 BHK'] -> '2 & 3 BHK'
 * - ['1 BHK', '2 BHK', '3 BHK'] -> '1, 2 & 3 BHK'
 * - ['Studio', '1 BHK'] -> 'Studio & 1 BHK'
 */
export function formatBhkSummary(configurations: string[]): string {
  const sorted = sortConfigurationsBhk(configurations);
  if (sorted.length === 0) return 'Residential';
  if (sorted.length === 1) return sorted[0];

  const allEndWithBhk = sorted.every((c) => c.endsWith(' BHK'));
  if (allEndWithBhk) {
    const prefixes = sorted.map((c) => c.replace(/\s*BHK$/, '').trim());
    if (prefixes.length === 2) {
      return `${prefixes[0]} & ${prefixes[1]} BHK`;
    }
    return `${prefixes.slice(0, -1).join(', ')} & ${prefixes[prefixes.length - 1]} BHK`;
  }

  if (sorted.length === 2) {
    return `${sorted[0]} & ${sorted[1]}`;
  }
  return `${sorted.slice(0, -1).join(', ')} & ${sorted[sorted.length - 1]}`;
}

export function buildGroupedCardHref(params: {
  isProject: boolean;
  slug: string;
  filterConfig?: string | null;
}): string {
  if (!params.isProject) {
    return `/property/${params.slug}`;
  }
  const cleanConfig = params.filterConfig?.trim();
  if (cleanConfig && cleanConfig !== 'all') {
    return `/projects/${params.slug}?config=${encodeURIComponent(cleanConfig)}`;
  }
  return `/projects/${params.slug}`;
}

export function buildGroupedPriceDisplay(params: {
  isProject: boolean;
  minPrice: number;
  maxPrice: number;
  listingType: 'sale' | 'rent';
}): string {
  const base = formatIndianMoney(params.minPrice);
  const minText = params.listingType === 'rent' ? `${base} / mo` : base;
  if (!params.isProject) {
    return minText;
  }
  return `From ${minText}`;
}
