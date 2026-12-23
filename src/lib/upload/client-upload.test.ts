import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  arrayBufferToHex,
  computeTargetDimensions,
  MAX_IMAGE_DIMENSION,
  THUMBNAIL_MAX_DIMENSION,
} from './client-upload-helpers.ts';

describe('client-upload pure helpers', () => {
  it('scales oversized landscape and portrait dimensions down to maxDimension preserving aspect ratio', () => {
    assert.deepEqual(computeTargetDimensions(3840, 2160, MAX_IMAGE_DIMENSION), {
      width: 1920,
      height: 1080,
    });
    assert.deepEqual(computeTargetDimensions(1080, 2160, THUMBNAIL_MAX_DIMENSION), {
      width: 240,
      height: 480,
    });
  });

  it('keeps dimensions unchanged when already within maxDimension', () => {
    assert.deepEqual(computeTargetDimensions(1200, 800, MAX_IMAGE_DIMENSION), {
      width: 1200,
      height: 800,
    });
  });

  it('handles zero or negative dimensions safely', () => {
    assert.deepEqual(computeTargetDimensions(0, 500, MAX_IMAGE_DIMENSION), {
      width: 1,
      height: 1,
    });
  });

  it('encodes ArrayBuffer bytes as lowercase 64-char hex', () => {
    const bytes = new Uint8Array([0, 15, 16, 255]);
    assert.equal(arrayBufferToHex(bytes.buffer), '000f10ff');
  });
});
