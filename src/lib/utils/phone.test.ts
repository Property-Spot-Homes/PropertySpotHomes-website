import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRegistrationPhone, toIndianMobile10 } from './phone.ts';

describe('registration & enquiry phone helpers', () => {
  it('normalizes 10-digit, 0-prefixed, and +91 Indian mobile numbers cleanly', () => {
    assert.deepEqual(normalizeRegistrationPhone('9876543210'), {
      valid: true,
      normalized: '+91 9876543210',
    });
    assert.deepEqual(normalizeRegistrationPhone('09876543210'), {
      valid: true,
      normalized: '+91 9876543210',
    });
    assert.deepEqual(normalizeRegistrationPhone('+91 98765 43210'), {
      valid: true,
      normalized: '+91 9876543210',
    });
  });

  it('supports explicit + country-coded international numbers and rejects invalid values', () => {
    assert.deepEqual(normalizeRegistrationPhone('+971 50 123 4567'), {
      valid: true,
      normalized: '+971501234567',
    });
    assert.equal(normalizeRegistrationPhone('').valid, false);
    assert.equal(normalizeRegistrationPhone('12345').valid, false);
    assert.equal(normalizeRegistrationPhone('5123456789').valid, false);
  });

  it('extracts canonical 10-digit Indian mobile numbers for enquiry forms', () => {
    assert.equal(toIndianMobile10('+91 9876543210'), '9876543210');
    assert.equal(toIndianMobile10('09876543210'), '9876543210');
    assert.equal(toIndianMobile10('98765 43210'), '9876543210');
    assert.equal(toIndianMobile10(null), '');
  });
});
