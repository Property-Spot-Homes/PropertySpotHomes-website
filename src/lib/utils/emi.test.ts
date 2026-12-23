import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateMonthlyEmi, convertTenureValue } from './emi.ts';

describe('emi calculator helpers', () => {
  it('computes monthly EMI, total interest, and total payable accurately', () => {
    const res = calculateMonthlyEmi({
      principal: 4_500_000,
      annualRatePct: 8.5,
      tenureMonths: 240,
    });
    assert.equal(res.emi, 39_052);
    assert.equal(res.principal, 4_500_000);
    assert.equal(res.totalPayment, 9_372_491);
    assert.equal(res.totalInterest, 4_872_491);
  });

  it('supports zero-interest loans without NaN/division by zero and guards non-positive inputs', () => {
    const zeroRate = calculateMonthlyEmi({
      principal: 1_200_000,
      annualRatePct: 0,
      tenureMonths: 120,
    });
    assert.deepEqual(zeroRate, {
      emi: 10_000,
      principal: 1_200_000,
      totalInterest: 0,
      totalPayment: 1_200_000,
    });

    const empty = calculateMonthlyEmi({
      principal: 0,
      annualRatePct: 8.5,
      tenureMonths: 240,
    });
    assert.deepEqual(empty, {
      emi: 0,
      principal: 0,
      totalInterest: 0,
      totalPayment: 0,
    });
  });

  it('converts between years and months cleanly', () => {
    assert.equal(convertTenureValue(20, 'years', 'months'), 240);
    assert.equal(convertTenureValue(180, 'months', 'years'), 15);
    assert.equal(convertTenureValue(6, 'months', 'years'), 1);
  });
});
