import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_DOCUMENT_UPLOAD_BYTES,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_BYTES,
  sanitizeSha256Hint,
  shouldDeleteR2Object,
  validateUploadMimeAndSize,
} from './media-assets-helpers.ts';

describe('media-assets upload validation & R2 ref-count helpers', () => {
  it('maps allowed MIME types to format kind and enforces per-kind server size caps', () => {
    const imgOk = validateUploadMimeAndSize('image/webp', 2 * 1024 * 1024);
    assert.equal(imgOk.ok, true);
    assert.equal(imgOk.kind, 'image');
    assert.equal(imgOk.extension, 'webp');

    const imgTooBig = validateUploadMimeAndSize('image/jpeg', MAX_IMAGE_UPLOAD_BYTES + 1);
    assert.equal(imgTooBig.ok, false);

    const pdfTooBig = validateUploadMimeAndSize('application/pdf', MAX_DOCUMENT_UPLOAD_BYTES + 1);
    assert.equal(pdfTooBig.ok, false);

    const vidOk = validateUploadMimeAndSize('video/mp4', MAX_VIDEO_UPLOAD_BYTES);
    assert.equal(vidOk.ok, true);
    assert.equal(vidOk.kind, 'video');

    const vidTooBig = validateUploadMimeAndSize('video/quicktime', MAX_VIDEO_UPLOAD_BYTES + 1);
    assert.equal(vidTooBig.ok, false);

    assert.equal(validateUploadMimeAndSize('image/svg+xml', 1024).ok, false);
    assert.equal(validateUploadMimeAndSize('video/mp4', 0).ok, false);
  });

  it('normalizes valid 64-hex SHA-256 hints and rejects malformed ones', () => {
    const validUpper = 'A'.repeat(64);
    assert.equal(sanitizeSha256Hint(validUpper), 'a'.repeat(64));
    assert.equal(sanitizeSha256Hint('not-a-hash'), null);
    assert.equal(sanitizeSha256Hint(''), null);
  });

  it('only authorizes R2 deletion when reference count reaches zero', () => {
    assert.equal(shouldDeleteR2Object(0), true);
    assert.equal(shouldDeleteR2Object(1), false);
    assert.equal(shouldDeleteR2Object(5), false);
    assert.equal(shouldDeleteR2Object(Number.NaN), false);
  });
});
