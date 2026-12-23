import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMedian,
  computeAverage,
  buildAskingPriceHistogram,
  VASAI_VIRAR_ASKING_BUCKETS,
} from './price-stats.ts';

describe('computeMedian', () => {
  it('returns null for empty input or only invalid/non-positive values', () => {
    assert.equal(computeMedian([]), null);
    assert.equal(computeMedian([0, -100, Number.NaN, Number.POSITIVE_INFINITY]), null);
  });

  it('returns the exact value for a single element', () => {
    assert.equal(computeMedian([4850]), 4850);
  });

  it('returns the middle element for an odd-length unsorted array', () => {
    assert.equal(computeMedian([6200, 4100, 5300]), 5300);
  });

  it('returns the mean of the two middle elements for an even-length unsorted array', () => {
    assert.equal(computeMedian([7000, 4500, 5000, 6000]), 5500);
  });

  it('remains robust against extreme high and low outliers', () => {
    assert.equal(computeMedian([4800, 5000, 5200, 5400, 950000]), 5200);
    assert.equal(computeMedian([10, 4800, 5000, 5200, 5400]), 5000);
  });
});

describe('computeAverage', () => {
  it('returns null on empty input and ignores non-positive numbers', () => {
    assert.equal(computeAverage([]), null);
    assert.equal(computeAverage([-500, 0, 4000, 6000]), 5000);
  });
});

describe('buildAskingPriceHistogram', () => {
  it('returns zero counts across all Vasai-Virar-Palghar buckets for empty input', () => {
    const result = buildAskingPriceHistogram([]);
    assert.equal(result.length, VASAI_VIRAR_ASKING_BUCKETS.length);
    assert.ok(result.every((b) => b.count === 0 && b.sharePct === 0));
  });

  it('places a single value into the matching half-open [min, max) bucket', () => {
    const result = buildAskingPriceHistogram([5500]); // exact boundary belongs to 5.5K-7K
    const bucket = result.find((b) => b.key === '5.5k-7k');
    assert.equal(bucket?.count, 1);
    assert.equal(bucket?.sharePct, 100);
  });

  it('bins mixed corridor values and extreme outliers accurately without throwing', () => {
    const inputs = [
      3200, // <4K
      3999, // <4K
      4500, // 4K-5.5K
      5200, // 4K-5.5K
      6100, // 5.5K-7K
      7800, // 7K-9K
      10500, // 9K-12K
      45000, // 12K+ outlier
      Number.NaN, // ignored
      -100, // ignored
    ];
    const result = buildAskingPriceHistogram(inputs);
    const byKey = Object.fromEntries(result.map((b) => [b.key, b]));

    assert.equal(byKey['lt-4k'].count, 2);
    assert.equal(byKey['4k-5.5k'].count, 2);
    assert.equal(byKey['5.5k-7k'].count, 1);
    assert.equal(byKey['7k-9k'].count, 1);
    assert.equal(byKey['9k-12k'].count, 1);
    assert.equal(byKey['12k-plus'].count, 1);
    assert.equal(byKey['12k-plus'].maxPsf, null);
    assert.equal(byKey['lt-4k'].sharePct, 25);
  });
});
