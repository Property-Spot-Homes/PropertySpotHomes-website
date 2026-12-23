import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  convertRateToPsf,
  detectPersonalDataHeaders,
  previewReadyReckonerCsv,
  previewRegistrationsCsv,
  SQM_TO_SQFT_FACTOR,
} from './insights-csv.ts';

describe('convertRateToPsf', () => {
  it('keeps ₹/sq.ft values intact and converts ₹/sq.metre accurately', () => {
    assert.equal(convertRateToPsf(4850.5, 'psf'), 4850.5);
    const psmInput = 5000 * SQM_TO_SQFT_FACTOR; // 53819.5
    assert.equal(convertRateToPsf(psmInput, 'psm'), 5000);
    assert.equal(convertRateToPsf(107639, 'psm'), 10000);
  });
});

describe('detectPersonalDataHeaders', () => {
  it('allows aggregate IGR & Ready Reckoner headers', () => {
    const res = detectPersonalDataHeaders([
      'locality_slug',
      'from_date',
      'to_date',
      'reg_count',
      'consideration_inr',
      'registered_rate_psf',
      'source',
    ]);
    assert.equal(res.rejected, false);
    assert.deepEqual(res.matchedColumns, []);
  });

  it('rejects any personal, PAN, address, party, phone, or document identifier headers', () => {
    const cases = [
      ['locality_slug', 'buyer_name', 'rate_psf'],
      ['locality_slug', 'PAN', 'gross_value'],
      ['locality_slug', 'address', 'transactions'],
      ['locality_slug', 'party', 'avg_rate_psf'],
      ['locality_slug', 'Name', 'year'],
      ['locality_slug', 'first_party', 'second_party'],
      ['locality_slug', 'aadhaar_no', 'mobile'],
    ];

    for (const headers of cases) {
      const check = detectPersonalDataHeaders(headers);
      assert.equal(check.rejected, true, `Expected rejection for headers: ${headers.join(', ')}`);
      assert.ok(check.matchedColumns.length > 0);
      assert.ok(check.error?.includes('personal/party data'));
    }
  });
});

describe('previewReadyReckonerCsv & previewRegistrationsCsv', () => {
  const known = new Set(['virar', 'virar-west', 'vasai', 'nalasopara']);

  it('parses valid Ready Reckoner CSV with sq.metre conversion & header aliases', () => {
    const csv = [
      'locality,asr_year,rr_rate_psm,sub_zone',
      'Virar West,2026,43055.6,ASR-01',
      'Vasai,2026,53819.5,ASR-02',
    ].join('\n');

    const res = previewReadyReckonerCsv(csv, 'psm', known);
    assert.equal(res.ok, true);
    assert.equal(res.validRows.length, 2);
    assert.equal(res.validRows[0].data.locality_slug, 'virar-west');
    assert.equal(res.validRows[0].data.rate_psf, 4000);
    assert.equal(res.validRows[1].data.rate_psf, 5000);
  });

  it('rejects registrations CSV containing personal data columns immediately', () => {
    const badCsv = [
      'locality_slug,period_start,period_end,transactions,gross_value,avg_rate_psf,party_name,PAN',
      'virar,2025-01-01,2025-12-31,100,500000000,4500,Rahul Sharma,ABCDE1234F',
    ].join('\n');

    const res = previewRegistrationsCsv(badCsv, 'psf', known);
    assert.equal(res.ok, false);
    assert.deepEqual(res.piiRejectedColumns, ['party_name', 'PAN']);
    assert.equal(res.validRows.length, 0);
    assert.ok(res.globalError?.includes('party_name'));
  });

  it('collects clear row-level errors for bad dates, negative values, and unknown localities', () => {
    const csv = [
      'locality_slug,period_start,period_end,transactions,gross_value,avg_rate_psf',
      'virar,2026-05-01,2026-01-01,100,50000000,4500',
      'unknown-city,2025-01-01,2025-12-31,50,10000000,4000',
    ].join('\n');

    const res = previewRegistrationsCsv(csv, 'psf', known);
    assert.equal(res.ok, false);
    assert.equal(res.rowErrors.length, 2);
    assert.ok(res.rowErrors[0].errors.some((e) => e.includes('period_end')));
    assert.ok(res.rowErrors[1].errors.some((e) => e.includes('Unknown locality_slug')));
  });
});
