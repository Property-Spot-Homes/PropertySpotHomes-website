import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatIndianMoney, formatIndianPriceRange } from './format-indian.ts';

describe('formatIndianMoney', () => {
  it('formats standard lakhs and crores cleanly', () => {
    assert.equal(formatIndianMoney(6_800_000), '₹68 L');
    assert.equal(formatIndianMoney(3_880_000), '₹38.8 L');
    assert.equal(formatIndianMoney(12_000_000), '₹1.2 Cr');
    assert.equal(formatIndianMoney(50_500_000), '₹5.05 Cr');
    assert.equal(formatIndianMoney(24_500), '₹24,500');
  });

  it('applies Indian comma grouping for values of 1,000 Cr and above', () => {
    assert.equal(formatIndianMoney(10_000_000_000), '₹1,000 Cr');
    assert.equal(formatIndianMoney(23_450_000_000), '₹2,345 Cr');
    assert.equal(formatIndianMoney(1_250_000_000_000), '₹1,25,000 Cr');
  });

  it('handles zero and invalid inputs safely', () => {
    assert.equal(formatIndianMoney(0), '₹0');
    assert.equal(formatIndianMoney(-500), '₹0');
    assert.equal(formatIndianMoney(Number.NaN), '₹0');
  });
});

describe('formatIndianPriceRange', () => {
  it('formats full ranges, single-bound prices, and missing prices', () => {
    assert.equal(formatIndianPriceRange(6_800_000, 50_500_000), '₹68 L – ₹5.05 Cr');
    assert.equal(formatIndianPriceRange(4_500_000, 4_500_000), '₹45 L');
    assert.equal(formatIndianPriceRange(4_500_000, null), 'From ₹45 L');
    assert.equal(formatIndianPriceRange(null, 8_200_000), 'Up to ₹82 L');
    assert.equal(formatIndianPriceRange(null, null), 'Price on request');
  });
});
