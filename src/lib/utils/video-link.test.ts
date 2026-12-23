import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseVideoLink, validateVideoLinkInput } from './video-link.ts';

describe('parseVideoLink & validateVideoLinkInput', () => {
  it('parses YouTube watch, youtu.be, shorts, live, and embed URLs into canonical embedUrl', () => {
    const watch = parseVideoLink('https://www.youtube.com/watch?v=dQw4w9WgXcQ&feature=share');
    assert.deepEqual(watch, {
      platform: 'youtube',
      canonicalUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    });

    const shortLink = parseVideoLink('https://youtu.be/dQw4w9WgXcQ?t=10');
    assert.deepEqual(shortLink, {
      platform: 'youtube',
      canonicalUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    });

    const shorts = parseVideoLink('https://www.youtube.com/shorts/abcDEF12345');
    assert.deepEqual(shorts, {
      platform: 'youtube',
      canonicalUrl: 'https://www.youtube.com/shorts/abcDEF12345',
      embedUrl: 'https://www.youtube.com/embed/abcDEF12345',
    });
  });

  it('parses Instagram post, reel/reels, tv, and user-prefixed URLs using plain /embed/', () => {
    const post = parseVideoLink('https://www.instagram.com/p/C8xYz12AbCd/?igsh=123');
    assert.deepEqual(post, {
      platform: 'instagram',
      canonicalUrl: 'https://www.instagram.com/p/C8xYz12AbCd/',
      embedUrl: 'https://www.instagram.com/p/C8xYz12AbCd/embed/',
    });

    const reel = parseVideoLink('https://www.instagram.com/reels/D12345_abc/');
    assert.deepEqual(reel, {
      platform: 'instagram',
      canonicalUrl: 'https://www.instagram.com/reel/D12345_abc/',
      embedUrl: 'https://www.instagram.com/reel/D12345_abc/embed/',
    });

    const userReel = parseVideoLink('https://instagram.com/propertyspot/reel/AbCdEf12345/');
    assert.deepEqual(userReel, {
      platform: 'instagram',
      canonicalUrl: 'https://www.instagram.com/reel/AbCdEf12345/',
      embedUrl: 'https://www.instagram.com/reel/AbCdEf12345/embed/',
    });

    const tv = parseVideoLink('https://www.instagram.com/tv/TvCode12345/');
    assert.deepEqual(tv, {
      platform: 'instagram',
      canonicalUrl: 'https://www.instagram.com/tv/TvCode12345/',
      embedUrl: 'https://www.instagram.com/tv/TvCode12345/embed/',
    });

    // Profile link without shortcode falls back safely to embedUrl: null
    const profile = parseVideoLink('https://www.instagram.com/propertyspothomes/');
    assert.equal(profile?.platform, 'instagram');
    assert.equal(profile?.embedUrl, null);
  });

  it('parses Facebook watch, page videos, reel, and fb.watch URLs into video.php embed', () => {
    const watch = parseVideoLink('https://www.facebook.com/watch/?v=10153231379946729');
    assert.equal(watch?.platform, 'facebook');
    assert.equal(watch?.canonicalUrl, 'https://www.facebook.com/watch/?v=10153231379946729');
    assert.equal(
      watch?.embedUrl,
      'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Fwatch%2F%3Fv%3D10153231379946729&show_text=false'
    );

    const fbWatch = parseVideoLink('https://fb.watch/abc123XYZ/');
    assert.equal(fbWatch?.platform, 'facebook');
    assert.equal(fbWatch?.canonicalUrl, 'https://fb.watch/abc123XYZ/');
    assert.ok(fbWatch?.embedUrl?.startsWith('https://www.facebook.com/plugins/video.php?href='));

    const pageVideo = parseVideoLink('https://www.facebook.com/propertyspot/videos/9876543210123/');
    assert.equal(pageVideo?.platform, 'facebook');
    assert.ok(pageVideo?.embedUrl?.includes('plugins/video.php'));
  });

  it('parses Vimeo standard and unlisted hash URLs into player.vimeo.com embeds', () => {
    const standard = parseVideoLink('https://vimeo.com/76979871');
    assert.deepEqual(standard, {
      platform: 'vimeo',
      canonicalUrl: 'https://vimeo.com/76979871',
      embedUrl: 'https://player.vimeo.com/video/76979871',
    });

    const unlisted = parseVideoLink('https://vimeo.com/76979871/ab12cd34ef');
    assert.deepEqual(unlisted, {
      platform: 'vimeo',
      canonicalUrl: 'https://vimeo.com/76979871/ab12cd34ef',
      embedUrl: 'https://player.vimeo.com/video/76979871?h=ab12cd34ef',
    });
  });

  it('accepts other HTTPS domains as outbound links with embedUrl = null and resists spoofed domains', () => {
    const other = parseVideoLink('https://www.loom.com/share/project-walkthrough-123');
    assert.deepEqual(other, {
      platform: 'other',
      canonicalUrl: 'https://www.loom.com/share/project-walkthrough-123',
      embedUrl: null,
    });

    const spoofed = parseVideoLink('https://evilinstagram.com/reel/AbCdEf12345/');
    assert.equal(spoofed?.platform, 'other');
    assert.equal(spoofed?.embedUrl, null);
  });

  it('rejects javascript:, data:, http:, credentials in URLs, malformed strings, and oversized URLs', () => {
    for (const bad of [
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'http://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'https://user:pass@www.youtube.com/watch?v=dQw4w9WgXcQ',
      'not a url',
      `https://www.youtube.com/watch?v=${'a'.repeat(2005)}`,
    ]) {
      assert.equal(parseVideoLink(bad), null, `Expected null for ${bad}`);
      assert.equal(validateVideoLinkInput(bad).valid, false, `Expected invalid for ${bad}`);
    }

    assert.deepEqual(validateVideoLinkInput('   '), {
      valid: true,
      normalizedUrl: null,
      parsed: null,
    });
  });
});
