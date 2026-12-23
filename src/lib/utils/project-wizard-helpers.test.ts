import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildQuickGenerateConfigs,
  buildWizardSavePayload,
  createEmptyConfigRow,
  duplicateConfigRow,
} from './project-wizard-helpers.ts';

describe('project-wizard-helpers', () => {
  it('quick-generates 1/2/3 BHK rows without duplicating existing configurations', () => {
    const existing = [createEmptyConfigRow('2 BHK', 0)];
    const generated = buildQuickGenerateConfigs(existing, 'P99000012345');

    assert.equal(generated.length, 3);
    assert.deepEqual(
      generated.map((r) => r.configuration),
      ['2 BHK', '1 BHK', '3 BHK']
    );
    assert.equal(generated[1].rera_number, 'P99000012345');
    assert.equal(generated[2].price, '7200000');
  });

  it('duplicates a configuration row cleanly as a new row without id/slug', () => {
    const src = {
      ...createEmptyConfigRow('2 BHK', 0),
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'existing-slug',
      unit_label: 'Tower A',
      price: '4800000',
    };
    const copy = duplicateConfigRow(src, 1);

    assert.equal(copy.id, null);
    assert.equal(copy.slug, null);
    assert.equal(copy.unit_label, 'Tower A Copy');
    assert.equal(copy.price, '4800000');
    assert.equal(copy.sort_order, 1);
  });

  it('omits project_media and configs when mediaDirty and configsDirty are false', () => {
    const payload = buildWizardSavePayload({
      projectId: '11111111-1111-4111-8111-111111111111',
      name: 'Skyline Heights',
      developerId: '22222222-2222-4222-8222-222222222222',
      localityId: '33333333-3333-4333-8333-333333333333',
      category: 'Apartment',
      listingType: 'sale',
      status: 'under_construction',
      reraNo: 'P9900001',
      possessionDate: '',
      description: 'Test project',
      amenities: ['Gymnasium'],
      totalFloors: '20',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '401208',
      fullAddress: 'Main Road',
      googleMapsLink: '',
      mapLat: '',
      mapLng: '',
      videoUrl: '',
      isFeatured: false,
      sortOrder: '100',
      isPublished: false,
      wizardStep: 1,
      projectMedia: [],
      configs: [],
      mediaDirty: false,
      configsDirty: false,
      syncRemovedConfigs: true,
    });

    assert.equal(payload.id, '11111111-1111-4111-8111-111111111111');
    assert.equal(payload.name, 'Skyline Heights');
    assert.equal(payload.developer_id, '22222222-2222-4222-8222-222222222222');
    assert.equal(payload.locality_id, '33333333-3333-4333-8333-333333333333');
    assert.equal('project_media' in payload, false);
    assert.equal('configs' in payload, false);
    assert.equal(payload.sync_removed_configs, false);
  });

  it('includes project_media and configs only when dirty flags are true', () => {
    const row = createEmptyConfigRow('1 BHK', 0);
    row.carpet_area_sqft = '450';
    row.price = '3500000';

    const payload = buildWizardSavePayload({
      projectId: '11111111-1111-4111-8111-111111111111',
      name: 'Skyline Heights',
      developerId: '22222222-2222-4222-8222-222222222222',
      localityId: '33333333-3333-4333-8333-333333333333',
      category: 'Apartment',
      listingType: 'sale',
      status: 'under_construction',
      reraNo: '',
      possessionDate: '',
      description: '',
      amenities: [],
      totalFloors: '',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '',
      fullAddress: '',
      googleMapsLink: '',
      mapLat: '',
      mapLng: '',
      videoUrl: '',
      isFeatured: false,
      sortOrder: '100',
      isPublished: true,
      wizardStep: 4,
      projectMedia: [
        {
          asset_id: '44444444-4444-4444-8444-444444444444',
          url: 'https://cdn.example.com/cover.webp',
          category: 'cover',
          sort_order: 0,
        },
      ],
      configs: [row],
      mediaDirty: true,
      configsDirty: true,
      syncRemovedConfigs: true,
    });

    assert.equal(Array.isArray(payload.project_media), true);
    assert.equal(Array.isArray(payload.configs), true);
    assert.equal(payload.sync_removed_configs, true);
  });
});
