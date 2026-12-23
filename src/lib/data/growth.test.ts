import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GROWTH_DATA,
  GROWTH_METRICS,
  formatGrowthNumber,
  getAddedLocationsForRow,
  getGrowthMetricHeadline,
  getGrowthRowByFy,
} from './growth.ts';

describe('growth spreadsheet data & calculations', () => {
  it('computes exact runtime sums and latest employee count', () => {
    const sqftMetric = GROWTH_METRICS.find((m) => m.key === 'sqftSold')!;
    const employeesMetric = GROWTH_METRICS.find((m) => m.key === 'employees')!;
    const soldValueMetric = GROWTH_METRICS.find((m) => m.key === 'soldValueCr')!;
    const enrolledMetric = GROWTH_METRICS.find((m) => m.key === 'propertiesEnrolled')!;

    const sqftHeadline = getGrowthMetricHeadline(GROWTH_DATA, sqftMetric);
    assert.equal(sqftHeadline.value, 267976);
    assert.equal(formatGrowthNumber(sqftHeadline.value), '2,67,976');
    assert.equal(sqftHeadline.periodLabel, 'Total, FY 21-22 to FY 26-27');

    const employeesHeadline = getGrowthMetricHeadline(GROWTH_DATA, employeesMetric);
    assert.equal(employeesHeadline.value, 35);
    assert.equal(formatGrowthNumber(employeesHeadline.value), '35');
    assert.equal(employeesHeadline.periodLabel, 'FY 26-27 (Current)');

    const soldValueHeadline = getGrowthMetricHeadline(GROWTH_DATA, soldValueMetric);
    assert.equal(soldValueHeadline.value, 235.27912);
    assert.equal(formatGrowthNumber(soldValueHeadline.value), '235.27912');
    assert.equal(soldValueHeadline.periodLabel, 'Total, FY 21-22 to FY 26-27');

    const enrolledHeadline = getGrowthMetricHeadline(GROWTH_DATA, enrolledMetric);
    assert.equal(enrolledHeadline.value, 3921);
    assert.equal(formatGrowthNumber(enrolledHeadline.value), '3,921');
    assert.equal(enrolledHeadline.periodLabel, 'Total, FY 21-22 to FY 26-27');
  });

  it('preserves exact decimal precision without rounding', () => {
    assert.equal(formatGrowthNumber(10.125), '10.125');
    assert.equal(formatGrowthNumber(17.775), '17.775');
    assert.equal(formatGrowthNumber(26.145), '26.145');
    assert.equal(formatGrowthNumber(37.1925), '37.1925');
    assert.equal(formatGrowthNumber(83.28162), '83.28162');
    assert.equal(formatGrowthNumber(60.76), '60.76');
  });

  it('computes added locations per year and omits FY 21-22', () => {
    assert.deepEqual(getAddedLocationsForRow(GROWTH_DATA, 0), []);
    assert.deepEqual(getAddedLocationsForRow(GROWTH_DATA, 1), ['Naigaon']);
    assert.deepEqual(getAddedLocationsForRow(GROWTH_DATA, 2), ['Palghar']);
    assert.deepEqual(getAddedLocationsForRow(GROWTH_DATA, 3), ['Virar']);
    assert.deepEqual(getAddedLocationsForRow(GROWTH_DATA, 4), [
      'Nalasopara',
      'Mirar Road',
      'Dahisar',
      'Borivali',
      'Kandivali',
    ]);
    assert.deepEqual(getAddedLocationsForRow(GROWTH_DATA, 5), ['Malad']);
  });

  it('preserves exact spelling including Mirar Road and current flag', () => {
    const fy2627 = getGrowthRowByFy('FY 26-27');
    assert.ok(fy2627);
    assert.equal(fy2627.current, true);
    assert.ok(fy2627.locationsServed.includes('Mirar Road'));
  });
});
