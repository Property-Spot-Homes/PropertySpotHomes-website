import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSaveProjectRpcPayload,
  mapProjectStatusToPossessionStatus,
  projectWizardInputSchema,
} from './project-wizard.ts';

describe('projectWizardInputSchema & status mapping', () => {
  it('maps project statuses explicitly to property possession statuses', () => {
    assert.equal(mapProjectStatusToPossessionStatus('new_launch'), 'new_launch');
    assert.equal(mapProjectStatusToPossessionStatus('under_construction'), 'under_construction');
    assert.equal(mapProjectStatusToPossessionStatus('ready_to_move'), 'ready_to_move');
  });

  it('allows saving a Step 1 draft without configurations yet', () => {
    const res = projectWizardInputSchema.safeParse({
      name: 'Greenview Enclave',
      developer_id: 'c1111111-0000-0000-0000-000000000001',
      locality_id: 'a1111111-0000-0000-0000-000000000001',
      is_published: false,
      wizard_step: 1,
      configs: [],
    });
    assert.equal(res.success, true);
  });

  it('blocks publishing from the wizard with 0 configurations and rejects bad video schemes', () => {
    const noConfigsPublish = projectWizardInputSchema.safeParse({
      name: 'Greenview Enclave',
      developer_id: 'c1111111-0000-0000-0000-000000000001',
      locality_id: 'a1111111-0000-0000-0000-000000000001',
      is_published: true,
      sync_removed_configs: true,
      configs: [],
    });
    assert.equal(noConfigsPublish.success, false);

    const badVideo = projectWizardInputSchema.safeParse({
      name: 'Greenview Enclave',
      developer_id: 'c1111111-0000-0000-0000-000000000001',
      locality_id: 'a1111111-0000-0000-0000-000000000001',
      video_url: 'javascript:alert(1)',
      is_published: false,
      configs: [],
    });
    assert.equal(badVideo.success, false);
  });

  it('accepts full project payload with Instagram reel link and multiple BHK configurations', () => {
    const valid = projectWizardInputSchema.safeParse({
      name: 'Greenview Enclave',
      developer_id: 'c1111111-0000-0000-0000-000000000001',
      locality_id: 'a1111111-0000-0000-0000-000000000001',
      video_url: 'https://www.instagram.com/reel/AbCdEf12345/',
      google_maps_link: 'https://maps.app.goo.gl/xyz123',
      map_lat: 19.4559,
      map_lng: 72.8115,
      is_published: true,
      sync_removed_configs: true,
      project_media: [
        {
          asset_id: '00000000-0000-4000-8000-000000000001',
          category: 'cover',
          sort_order: 0,
        },
      ],
      configs: [
        {
          configuration: '1 BHK',
          carpet_area_sqft: 430,
          price: 3400000,
          use_custom_media: false,
        },
        {
          configuration: '2 BHK',
          carpet_area_sqft: 640,
          price: 5100000,
          use_custom_media: true,
        },
      ],
    });
    assert.equal(valid.success, true);
    if (valid.success) {
      // Schema does not inject a status when omitted so updates preserve existing row status;
      // SQL defaults omitted status on NEW configs to 'published'.
      assert.equal(valid.data.configs?.[0]?.status, undefined);
      const rpc = buildSaveProjectRpcPayload(valid.data, valid.data as any, {
        resolvedSlug: 'greenview-enclave',
        inlineLocalityPayload: null,
        googleMapsLink: 'https://maps.app.goo.gl/xyz123',
        videoUrl: 'https://www.instagram.com/reel/AbCdEf12345/',
      });
      assert.equal('status' in (rpc.p_configs?.[0] ?? {}), false);
    }
  });

  it('sends NULL for absent project_media and configs, while preserving explicit empty array []', () => {
    const step1Raw = {
      name: 'Step 1 Draft Only',
      developer_id: 'c1111111-0000-0000-0000-000000000001',
      locality_id: 'a1111111-0000-0000-0000-000000000001',
      is_published: false,
      wizard_step: 1,
    };
    const parsedStep1 = projectWizardInputSchema.safeParse(step1Raw);
    assert.equal(parsedStep1.success, true);
    if (parsedStep1.success) {
      const rpc = buildSaveProjectRpcPayload(parsedStep1.data, step1Raw, {
        resolvedSlug: 'step-1-draft-only',
        inlineLocalityPayload: null,
        googleMapsLink: null,
        videoUrl: null,
      });
      assert.equal(rpc.p_project_media, null);
      assert.equal(rpc.p_configs, null);
      assert.equal('price_min' in rpc.p_project, false);
      assert.equal('price_max' in rpc.p_project, false);
    }

    const explicitClearRaw = {
      name: 'Clear Media Explicitly',
      developer_id: 'c1111111-0000-0000-0000-000000000001',
      locality_id: 'a1111111-0000-0000-0000-000000000001',
      is_published: false,
      project_media: [],
      configs: [
        {
          id: 'd1111111-0000-4000-8000-000000000001',
          configuration: '2 BHK',
          carpet_area_sqft: 620,
          price: 5100000,
          use_custom_media: false,
        },
      ],
    };
    const parsedClear = projectWizardInputSchema.safeParse(explicitClearRaw);
    assert.equal(parsedClear.success, true);
    if (parsedClear.success) {
      const rpc = buildSaveProjectRpcPayload(parsedClear.data, explicitClearRaw, {
        resolvedSlug: 'clear-media-explicitly',
        inlineLocalityPayload: null,
        googleMapsLink: null,
        videoUrl: null,
      });
      assert.deepEqual(rpc.p_project_media, []);
      assert.equal(Array.isArray(rpc.p_configs), true);
      assert.equal('status' in (rpc.p_configs?.[0] ?? {}), false);
    }
  });

  it('omits absent scalar keys on partial project & config updates while allowing id+price', () => {
    const partialRaw = {
      id: 'b1111111-0000-4000-8000-000000000001',
      name: 'Skyline Updated Name',
      developer_id: 'c1111111-0000-0000-0000-000000000001',
      locality_id: 'a1111111-0000-0000-0000-000000000001',
      configs: [
        {
          id: 'd1111111-0000-4000-8000-000000000001',
          price: 4150000,
        },
      ],
    };

    const parsed = projectWizardInputSchema.safeParse(partialRaw);
    assert.equal(parsed.success, true);
    if (parsed.success) {
      const rpc = buildSaveProjectRpcPayload(parsed.data, partialRaw, {
        resolvedSlug: 'skyline-updated-name',
        inlineLocalityPayload: null,
        googleMapsLink: null,
        videoUrl: null,
      });
      assert.equal(rpc.p_project_media, null);
      for (const omittedProjectKey of [
        'is_published',
        'is_featured',
        'sort_order',
        'wizard_step',
        'video_url',
        'description',
        'amenities',
        'rera_no',
        'possession_date',
        'full_address',
        'pincode',
        'google_maps_link',
        'map_lat',
        'map_lng',
        'total_floors',
        'price_min',
        'price_max',
        'slug',
      ]) {
        assert.equal(omittedProjectKey in rpc.p_project, false, `Expected ${omittedProjectKey} to be omitted`);
      }

      const cfgObj = rpc.p_configs?.[0] ?? {};
      assert.equal(cfgObj.id, 'd1111111-0000-4000-8000-000000000001');
      assert.equal(cfgObj.price, 4150000);
      for (const omittedCfgKey of [
        'configuration',
        'unit_label',
        'sort_order',
        'rera_number',
        'furnishing',
        'parking',
        'bathrooms',
        'sale_type',
        'floor',
        'carpet_area_sqft',
        'status',
        'media',
        'use_custom_media',
      ]) {
        assert.equal(omittedCfgKey in cfgObj, false, `Expected config ${omittedCfgKey} to be omitted`);
      }
    }

    // Missing price/area on NEW config (no id) must fail validation
    const missingNewCfgFields = projectWizardInputSchema.safeParse({
      name: 'New Project Missing Config Fields',
      developer_id: 'c1111111-0000-0000-0000-000000000001',
      locality_id: 'a1111111-0000-0000-0000-000000000001',
      configs: [{ configuration: '2 BHK' }],
    });
    assert.equal(missingNewCfgFields.success, false);
  });

  it('rejects sync_removed_configs=true when configs is empty or absent even on draft save', () => {
    const emptySync = projectWizardInputSchema.safeParse({
      name: 'Greenview Enclave',
      developer_id: 'c1111111-0000-0000-0000-000000000001',
      locality_id: 'a1111111-0000-0000-0000-000000000001',
      is_published: false,
      sync_removed_configs: true,
      configs: [],
    });
    assert.equal(emptySync.success, false);

    const absentSync = projectWizardInputSchema.safeParse({
      name: 'Greenview Enclave',
      developer_id: 'c1111111-0000-0000-0000-000000000001',
      locality_id: 'a1111111-0000-0000-0000-000000000001',
      is_published: false,
      sync_removed_configs: true,
    });
    assert.equal(absentSync.success, false);
  });
});
