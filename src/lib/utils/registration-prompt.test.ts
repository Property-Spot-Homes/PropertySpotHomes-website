import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getNextRegistrationPromptDelayMs,
  hasSeenRegistrationPrompt,
  isAuthOrAdminRoute,
  isPropertyOrProjectRoute,
  markRegistrationPromptSeen,
  REGISTRATION_PROMPT_DELAY_MS,
  REGISTRATION_PROMPT_STORAGE_KEY,
} from './registration-prompt.ts';

describe('registration optional once-per-session prompt gating', () => {
  it('opens once after 10 seconds on general browsing pages', () => {
    assert.equal(REGISTRATION_PROMPT_DELAY_MS, 10_000);
    assert.equal(REGISTRATION_PROMPT_STORAGE_KEY, 'ps_reg_prompt_seen');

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
          hasSeenInSession: false,
          hasOtherModalOpen: false,
        }),
        10_000,
        `expected 10s delay on open page ${openPath}`
      );
    }
  });

  it('never reopens once seen or dismissed in the same browser session', () => {
    assert.equal(
      getNextRegistrationPromptDelayMs({
        isLoggedIn: false,
        pathname: '/',
        authParam: null,
        hasSeenInSession: true,
      }),
      null
    );
    assert.equal(hasSeenRegistrationPrompt(), false);
    assert.doesNotThrow(() => markRegistrationPromptSeen());
  });

  it('never opens on property, project, admin, or auth routes or while another modal is open', () => {
    assert.equal(getNextRegistrationPromptDelayMs({ isLoggedIn: true, pathname: '/' }), null);
    assert.equal(getNextRegistrationPromptDelayMs({ isLoggedIn: null, pathname: '/' }), null);
    assert.equal(
      getNextRegistrationPromptDelayMs({ isLoggedIn: false, pathname: '/', authParam: 'register' }),
      null
    );
    assert.equal(
      getNextRegistrationPromptDelayMs({
        isLoggedIn: false,
        pathname: '/buy',
        hasOtherModalOpen: true,
      }),
      null
    );

    for (const detailRoute of [
      '/property/deep-sky-2-bhk',
      '/projects/deep-sky',
    ]) {
      assert.equal(isPropertyOrProjectRoute(detailRoute), true);
      assert.equal(
        getNextRegistrationPromptDelayMs({ isLoggedIn: false, pathname: detailRoute }),
        null
      );
    }

    for (const blocked of ['/admin/dashboard', '/login', '/register', '/auth/reset-password']) {
      assert.equal(isAuthOrAdminRoute(blocked), true);
      assert.equal(getNextRegistrationPromptDelayMs({ isLoggedIn: false, pathname: blocked }), null);
    }
  });
});
