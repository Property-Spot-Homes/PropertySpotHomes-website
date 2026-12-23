export interface PriceBucketDef {
  key: string;
  label: string;
  rangeLabel: string;
  minPsf: number;
  maxPsf: number; // exclusive upper bound; Infinity for top bucket
}

export interface AskingPriceBucketResult {
  key: string;
  label: string;
  rangeLabel: string;
  minPsf: number;
  maxPsf: number | null; // null when Infinity for JSON serialization
  count: number;
  sharePct: number;
}

/**
 * Bucket edges tuned for the Vasai–Virar–Palghar–Mira-Bhayandar corridor
 * (carpet-area asking ₹/sq.ft), with a top 12K+ bucket for Borivali/Andheri.
 */
export const VASAI_VIRAR_ASKING_BUCKETS: PriceBucketDef[] = [
  { key: 'lt-4k', label: '<₹4K', rangeLabel: 'Below ₹4,000/sq.ft', minPsf: 0, maxPsf: 4000 },
  { key: '4k-5.5k', label: '₹4K–5.5K', rangeLabel: '₹4,000–₹5,500/sq.ft', minPsf: 4000, maxPsf: 5500 },
  { key: '5.5k-7k', label: '₹5.5K–7K', rangeLabel: '₹5,500–₹7,000/sq.ft', minPsf: 5500, maxPsf: 7000 },
  { key: '7k-9k', label: '₹7K–9K', rangeLabel: '₹7,000–₹9,000/sq.ft', minPsf: 7000, maxPsf: 9000 },
  { key: '9k-12k', label: '₹9K–12K', rangeLabel: '₹9,000–₹12,000/sq.ft', minPsf: 9000, maxPsf: 12000 },
  { key: '12k-plus', label: '₹12K+', rangeLabel: '₹12,000+/sq.ft', minPsf: 12000, maxPsf: Number.POSITIVE_INFINITY },
];

/**
 * Computes exact median of finite positive numeric values.
 * Returns null if no valid finite positive values are present.
 */
export function computeMedian(values: readonly number[]): number | null {
  const valid = values.filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  if (valid.length === 0) return null;

  const mid = Math.floor(valid.length / 2);
  if (valid.length % 2 === 0) {
    return (valid[mid - 1] + valid[mid]) / 2;
  }
  return valid[mid];
}

/**
 * Computes arithmetic mean of finite positive numeric values.
 * Returns null if no valid finite positive values are present.
 */
export function computeAverage(values: readonly number[]): number | null {
  const valid = values.filter((v) => Number.isFinite(v) && v > 0);
  if (valid.length === 0) return null;

  const sum = valid.reduce((acc, v) => acc + v, 0);
  return sum / valid.length;
}

/**
 * Bins ₹/sq.ft values into histogram buckets.
 * Non-finite or non-positive values are ignored.
 */
export function buildAskingPriceHistogram(
  psfValues: readonly number[],
  buckets: readonly PriceBucketDef[] = VASAI_VIRAR_ASKING_BUCKETS
): AskingPriceBucketResult[] {
  const valid = psfValues.filter((v) => Number.isFinite(v) && v > 0);
  const total = valid.length;
  const counts = new Array<number>(buckets.length).fill(0);

  for (const val of valid) {
    const idx = buckets.findIndex((b) => val >= b.minPsf && val < b.maxPsf);
    if (idx !== -1) {
      counts[idx] += 1;
    }
  }

  return buckets.map((bucket, idx) => ({
    key: bucket.key,
    label: bucket.label,
    rangeLabel: bucket.rangeLabel,
    minPsf: bucket.minPsf,
    maxPsf: Number.isFinite(bucket.maxPsf) ? bucket.maxPsf : null,
    count: counts[idx],
    sharePct: total > 0 ? Math.round((counts[idx] / total) * 1000) / 10 : 0,
  }));
}
