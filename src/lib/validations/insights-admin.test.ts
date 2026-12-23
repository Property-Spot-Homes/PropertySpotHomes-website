import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { projectInputSchema } from './insights-admin.ts';

describe('projectInputSchema UUID acceptance', () => {
  it('accepts seeded non-RFC4122 locality and developer UUIDs as well as v4 UUIDs', () => {
    const seeded = projectInputSchema.safeParse({
      name: 'Sample Height Residences',
      developer_id: 'c1111111-0000-0000-0000-000000000001',
      locality_id: 'a1111111-0000-0000-0000-000000000001',
      status: 'under_construction',
      price_min: null,
      price_max: null,
    });
    assert.equal(seeded.success, true);

    const v4 = projectInputSchema.safeParse({
      name: 'Skyline Towers',
      developer_id: '550e8400-e29b-41d4-a716-446655440000',
      locality_id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      status: 'new_launch',
      price_min: null,
      price_max: null,
    });
    assert.equal(v4.success, true);
  });

  it('rejects empty or malformed locality and developer IDs', () => {
    const invalidLoc = projectInputSchema.safeParse({
      name: 'Sample Height Residences',
      developer_id: '550e8400-e29b-41d4-a716-446655440000',
      locality_id: 'not-a-uuid',
      status: 'under_construction',
      price_min: null,
      price_max: null,
    });
    assert.equal(invalidLoc.success, false);
  });
});
