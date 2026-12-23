import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isAuthorizedCronRequest } from './cron-auth.ts';

describe('isAuthorizedCronRequest', () => {
  it('fails closed when CRON_SECRET is missing or empty', () => {
    assert.equal(isAuthorizedCronRequest(undefined, 'Bearer anything'), false);
    assert.equal(isAuthorizedCronRequest('', 'Bearer '), false);
    assert.equal(isAuthorizedCronRequest('   ', null), false);
  });

  it('rejects missing, malformed, or wrong bearer headers', () => {
    assert.equal(isAuthorizedCronRequest('top-secret', null), false);
    assert.equal(isAuthorizedCronRequest('top-secret', 'top-secret'), false);
    assert.equal(isAuthorizedCronRequest('top-secret', 'Bearer wrong'), false);
    assert.equal(isAuthorizedCronRequest('top-secret', 'Bearer top-secrex'), false);
  });

  it('accepts exact Bearer token match', () => {
    assert.equal(isAuthorizedCronRequest('top-secret', 'Bearer top-secret'), true);
  });
});
