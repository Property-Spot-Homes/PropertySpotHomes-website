import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isAutoHeroPropertyStat, resolveHeroPropertyStat } from './hero-stats.ts';

describe('hero property stats helper', () => {
  it('treats empty, auto, and legacy 500+ values as automatic live mode', () => {
    assert.equal(isAutoHeroPropertyStat(undefined), true);
    assert.equal(isAutoHeroPropertyStat(''), true);
    assert.equal(isAutoHeroPropertyStat('auto'), true);
    assert.equal(isAutoHeroPropertyStat('AUTO'), true);
    assert.equal(isAutoHeroPropertyStat('500+'), true);
    assert.equal(isAutoHeroPropertyStat('45+'), false);
  });

  it('automatically reflects increases in live published property count when in auto mode', () => {
    assert.equal(resolveHeroPropertyStat('auto', 30), '30');
    assert.equal(resolveHeroPropertyStat('auto', 31), '31');
    assert.equal(resolveHeroPropertyStat('', 42), '42');
    assert.equal(resolveHeroPropertyStat('auto', null), '—');
  });

  it('respects explicit manual admin override when auto mode is disabled', () => {
    assert.equal(resolveHeroPropertyStat('35+', 31), '35+');
  });
});
