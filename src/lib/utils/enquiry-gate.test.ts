import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ENQUIRY_UNLOCKED_STORAGE_KEY,
  formatEnquiryMessageWithPrefix,
  getGateModalCopy,
  readEnquiryUnlockedFlag,
  writeEnquiryUnlockedFlag,
} from './enquiry-gate.ts';

describe('enquiry-gate helpers', () => {
  it('prefixes enquiry messages cleanly without duplicating existing prefixes', () => {
    assert.equal(
      formatEnquiryMessageWithPrefix('[Brochure]', 'Please share details.'),
      '[Brochure] Please share details.'
    );
    assert.equal(
      formatEnquiryMessageWithPrefix('[Brochure]', '[Brochure] Already prefixed.'),
      '[Brochure] Already prefixed.'
    );
    assert.equal(formatEnquiryMessageWithPrefix('[View Number]', ''), '[View Number]');
    assert.equal(formatEnquiryMessageWithPrefix(null, 'Hello'), 'Hello');
    assert.equal(formatEnquiryMessageWithPrefix(null, ''), undefined);
  });

  it('builds consistent intent prefixes and modal copy across all four actions', () => {
    assert.equal(getGateModalCopy('site_visit', 'Deep Sky').prefix, '[Site Visit]');
    assert.equal(getGateModalCopy('view_number', 'Deep Sky').prefix, '[View Number]');
    assert.equal(getGateModalCopy('brochure', 'Deep Sky').prefix, '[Brochure]');
    assert.equal(getGateModalCopy('view_map', 'Deep Sky').prefix, '[View Map]');
    assert.ok(getGateModalCopy('brochure', 'Deep Sky').title.includes('Brochure'));
  });

  it('handles missing window/sessionStorage gracefully in SSR and restricted contexts', () => {
    assert.equal(ENQUIRY_UNLOCKED_STORAGE_KEY, 'ps_enquiry_gate_unlocked');
    assert.equal(readEnquiryUnlockedFlag(), false);
    assert.doesNotThrow(() => writeEnquiryUnlockedFlag());
  });
});
