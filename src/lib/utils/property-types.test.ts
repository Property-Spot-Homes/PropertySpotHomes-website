import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  expandCategoryFilterValues,
  inferCategoryForConfiguration,
  normalizePropertyCategory,
} from './property-types.ts';

describe('property-types helpers', () => {
  it('normalizes legacy and commercial/shop aliases to canonical PropertyCategory', () => {
    assert.equal(normalizePropertyCategory('apartment'), 'Apartment');
    assert.equal(normalizePropertyCategory('flats'), 'Apartment');
    assert.equal(normalizePropertyCategory('villa'), 'Bungalow');
    assert.equal(normalizePropertyCategory('Commercial Spaces'), 'Commercial');
    assert.equal(normalizePropertyCategory('office space'), 'Commercial');
    assert.equal(normalizePropertyCategory('ground floor shop'), 'Shop');
    assert.equal(normalizePropertyCategory('Shop'), 'Shop');
    assert.equal(normalizePropertyCategory('na plot'), 'Plot');
    assert.equal(normalizePropertyCategory('all'), '');
  });

  it('expands Commercial filter to cover mixed-use Shop units while keeping Shop specific', () => {
    assert.deepEqual(expandCategoryFilterValues('Commercial'), ['Commercial', 'Shop']);
    assert.deepEqual(expandCategoryFilterValues('Shop'), ['Shop']);
    assert.deepEqual(expandCategoryFilterValues('Plot'), ['Plot']);
    assert.deepEqual(expandCategoryFilterValues(''), []);
  });

  it('infers unit category cleanly for ground-floor shops and commercial/plot configs', () => {
    assert.equal(inferCategoryForConfiguration('Shop', 'Apartment'), 'Shop');
    assert.equal(inferCategoryForConfiguration('Office Space', 'Apartment'), 'Commercial');
    assert.equal(inferCategoryForConfiguration('Plot', 'Bungalow'), 'Plot');
    assert.equal(inferCategoryForConfiguration('2 BHK', 'Apartment'), 'Apartment');
  });
});
