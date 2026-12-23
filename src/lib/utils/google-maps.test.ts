import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  hasValidMapCoordinates,
  isShortGoogleMapsUrl,
  MAX_GOOGLE_MAPS_URL_LENGTH,
  parseGoogleMapsCoordinates,
  validateGoogleMapsUrl,
} from './google-maps.ts';

describe('validateGoogleMapsUrl', () => {
  it('accepts official HTTPS Google Maps full URLs and short links', () => {
    const validUrls = [
      'https://www.google.com/maps/place/Virar+West/@19.467,72.796,15z',
      'https://google.com/maps?q=19.385,72.812',
      'https://maps.google.com/?ll=19.2813,72.8685',
      'https://maps.app.goo.gl/AbCdEf12345',
      'https://goo.gl/maps/xyz987',
    ];

    for (const url of validUrls) {
      const res = validateGoogleMapsUrl(url);
      assert.equal(res.valid, true, `Expected valid URL: ${url}`);
    }

    assert.equal(validateGoogleMapsUrl('').valid, true);
    assert.equal(validateGoogleMapsUrl('').normalizedUrl, null);
  });

  it('rejects malicious, insecure http, non-maps paths, and oversized URLs', () => {
    const invalidUrls = [
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'http://www.google.com/maps?q=19.4,72.8',
      'https://evil.com/maps.google.com/@19.4,72.8',
      'https://maps.google.com.attacker.in/place',
      'https://www.google.com/search?q=virar',
      'https://goo.gl/other/1234',
      'https://user:pass@www.google.com/maps',
      'not a url',
      `https://www.google.com/maps?q=${'a'.repeat(MAX_GOOGLE_MAPS_URL_LENGTH)}`,
    ];

    for (const url of invalidUrls) {
      const res = validateGoogleMapsUrl(url);
      assert.equal(res.valid, false, `Expected invalid URL: ${url}`);
      assert.ok(res.error && res.error.length > 0);
    }
  });
});

describe('parseGoogleMapsCoordinates & short links', () => {
  it('parses !3d!4d pin coordinates before viewport @lat,lng', () => {
    const url =
      'https://www.google.com/maps/place/Test/@19.4000,72.8000,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d19.455912!4d72.811456!16s';
    assert.deepEqual(parseGoogleMapsCoordinates(url), {
      lat: 19.455912,
      lng: 72.811456,
    });
  });

  it('parses @lat,lng and ?q=lat,lng URLs', () => {
    assert.deepEqual(
      parseGoogleMapsCoordinates('https://www.google.com/maps/@19.2307,72.8425,16z'),
      { lat: 19.2307, lng: 72.8425 }
    );

    assert.deepEqual(
      parseGoogleMapsCoordinates('https://maps.google.com/?q=19.1197,72.8696'),
      { lat: 19.1197, lng: 72.8696 }
    );
  });

  it('never fetches or parses coordinates from short links, and rejects out-of-range coords', () => {
    assert.equal(isShortGoogleMapsUrl('https://maps.app.goo.gl/ExamplePin'), true);
    assert.equal(parseGoogleMapsCoordinates('https://maps.app.goo.gl/ExamplePin'), null);
    assert.equal(parseGoogleMapsCoordinates('https://goo.gl/maps/ExamplePin'), null);
    assert.equal(parseGoogleMapsCoordinates('https://www.google.com/maps/@99.5,220.1,15z'), null);
  });

  it('builds safe Google Maps directions URLs for valid coordinates', () => {
    assert.equal(
      buildGoogleMapsDirectionsUrl(19.4559, 72.8114),
      'https://www.google.com/maps/dir/?api=1&destination=19.4559%2C72.8114'
    );
    assert.equal(buildGoogleMapsDirectionsUrl(95, 72.8), null);
    assert.equal(buildGoogleMapsDirectionsUrl(null, 72.8), null);
    assert.equal(buildGoogleMapsDirectionsUrl(0, 0), null);
  });

  it('rejects Null Island (0, 0), parses !1d!2d directions URLs, and builds embed URLs', () => {
    assert.equal(hasValidMapCoordinates(0, 0), false);
    assert.equal(hasValidMapCoordinates('0', '0'), false);
    assert.equal(hasValidMapCoordinates(19.394176, 72.843623), true);

    const dirUrl =
      'https://www.google.com/maps/dir/19.45,72.79/Seabreeze/@19.45,72.77,15z/data=!1m5!1m1!1s0x0:0x0!2m2!1d72.8058343!2d19.4752792';
    assert.deepEqual(parseGoogleMapsCoordinates(dirUrl), {
      lat: 19.475279,
      lng: 72.805834,
    });

    assert.equal(
      buildGoogleMapsEmbedUrl(19.394176, 72.843623, 16),
      'https://maps.google.com/maps?q=19.394176%2C72.843623&z=16&output=embed'
    );
    assert.equal(buildGoogleMapsEmbedUrl(0, 0), null);
  });
});
