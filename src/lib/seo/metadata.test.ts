import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildShareMetadata,
  DEFAULT_OG_IMAGE_URL,
  resolveShareImageUrl,
  SITE_URL,
} from './metadata.ts';

describe('share metadata helper', () => {
  it('resolves empty and placeholder images to the default absolute OG banner', () => {
    assert.equal(resolveShareImageUrl(null), DEFAULT_OG_IMAGE_URL);
    assert.equal(resolveShareImageUrl('/placeholder-property.jpg'), DEFAULT_OG_IMAGE_URL);
    assert.equal(
      resolveShareImageUrl('https://images.unsplash.com/photo-1545324418-cc1a3fa10c00'),
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00'
    );
  });

  it('builds full openGraph and twitter preview tags for any page', () => {
    const meta = buildShareMetadata({
      title: 'Explore All Localities | Property Spot Homes',
      description: 'Verified neighborhoods across the Palghar–Andheri corridor.',
      path: '/localities',
    });

    assert.equal(meta.alternates?.canonical, `${SITE_URL}/localities`);
    assert.equal(meta.openGraph?.url, `${SITE_URL}/localities`);
    assert.equal(meta.openGraph?.siteName, 'Property Spot Homes');
    const ogImages = Array.isArray(meta.openGraph?.images) ? meta.openGraph.images : [];
    assert.equal(ogImages.length, 1);
    assert.deepEqual(meta.twitter, {
      card: 'summary_large_image',
      title: 'Explore All Localities | Property Spot Homes',
      description: 'Verified neighborhoods across the Palghar–Andheri corridor.',
      images: [DEFAULT_OG_IMAGE_URL],
    });
  });
});
