import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getNextRegistrationPromptDelayMs,
  isAuthOrAdminRoute,
  REGISTRATION_PROMPT_DELAY_MS,
  REGISTRATION_PROMPT_RETRY_DELAY_MS,
} from './registration-prompt.ts';

describe('registration recurring prompt gating', () => {
  it('uses a 10-second initial delay and prompts unregistered visitors on homepage and open pages', () => {
    assert.equal(REGISTRATION_PROMPT_DELAY_MS, 10_000);
    assert.equal(REGISTRATION_PROMPT_RETRY_DELAY_MS, 25_000);

    for (const openPath of [
      '/',
      '/about',
      '/about/directors/pravesh-dubey',
      '/careers',
      '/careers/senior-sales-executive',
      '/contact',
      '/blog',
      '/blog/some-article',
      '/buy',
      '/rent',
      '/localities',
    ]) {
      assert.equal(
        getNextRegistrationPromptDelayMs({
          isLoggedIn: false,
          pathname: openPath,
          authParam: null,
          dismissCount: 0,
        }),
        10_000,
        `expected 10s initial delay on open page ${openPath}`
      );
    }
  });

  it('re-prompts unregistered visitors after a cooldown when dismissed without registering', () => {
    assert.equal(
      getNextRegistrationPromptDelayMs({
        isLoggedIn: false,
        pathname: '/',
        authParam: null,
        dismissCount: 1,
      }),
      25_000
    );
    assert.equal(
      getNextRegistrationPromptDelayMs({
        isLoggedIn: false,
        pathname: '/blog',
        authParam: null,
        dismissCount: 3,
      }),
      25_000
    );
  });

  it('stops prompting when logged in, loading, auth modal open, or on admin/auth routes', () => {
    assert.equal(getNextRegistrationPromptDelayMs({ isLoggedIn: true, pathname: '/' }), null);
    assert.equal(getNextRegistrationPromptDelayMs({ isLoggedIn: null, pathname: '/' }), null);
    assert.equal(
      getNextRegistrationPromptDelayMs({ isLoggedIn: false, pathname: '/', authParam: 'register' }),
      null
    );
    for (const blocked of ['/admin/dashboard', '/login', '/register', '/auth/reset-password']) {
      assert.equal(isAuthOrAdminRoute(blocked), true);
      assert.equal(getNextRegistrationPromptDelayMs({ isLoggedIn: false, pathname: blocked }), null);
    }
  });
});
