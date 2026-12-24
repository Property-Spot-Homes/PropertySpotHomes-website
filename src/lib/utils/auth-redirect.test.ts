import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getSafeInternalRedirect } from './auth-redirect.ts';

describe('getSafeInternalRedirect', () => {
  it('accepts allow-listed internal routes with query strings', () => {
    assert.equal(getSafeInternalRedirect('/profile'), '/profile');
    assert.equal(getSafeInternalRedirect('/admin/projects?tab=projects'), '/admin/projects?tab=projects');
    assert.equal(getSafeInternalRedirect('/properties-in-virar-west'), '/properties-in-virar-west');
    assert.equal(getSafeInternalRedirect('/support'), '/support');
    assert.equal(getSafeInternalRedirect('/projects/sunteck-west-world?config=2%20BHK'), '/projects/sunteck-west-world?config=2%20BHK');
  });

  it('rejects external URLs, protocol-relative paths, backslashes, and disallowed routes', () => {
    assert.equal(getSafeInternalRedirect('https://evil.com/phish'), null);
    assert.equal(getSafeInternalRedirect('//evil.com/phish'), null);
    assert.equal(getSafeInternalRedirect('/\\evil.com'), null);
    assert.equal(getSafeInternalRedirect('/%2fevil.com'), null);
    assert.equal(getSafeInternalRedirect('javascript:alert(1)'), null);
    assert.equal(getSafeInternalRedirect('/unknown-external-bounce'), null);
    assert.equal(getSafeInternalRedirect(''), null);
    assert.equal(getSafeInternalRedirect(null), null);
  });
});
