import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DIRECTORS_DATA,
  getAllDirectors,
  getDirectorBySlug,
  getDirectorInitials,
  getDirectorMetaDescription,
  getOtherDirectors,
} from './directors.ts';

describe('directors data & helpers', () => {
  it('contains the 4 real directors in the specified order', () => {
    const directors = getAllDirectors();
    assert.deepEqual(
      directors.map((d) => d.slug),
      ['pravesh-dubey', 'vijay-jha', 'darshan-tiwari', 'mithilesh-kumar']
    );
    assert.equal(
      DIRECTORS_DATA.taglineHeading,
      'Four Leaders. Diverse Expertise. One Vision – Transforming Real Estate Through Trust, Transparency & Excellence.'
    );
  });

  it('resolves director by slug and lists the other 3 directors', () => {
    const pravesh = getDirectorBySlug('pravesh-dubey');
    assert.ok(pravesh);
    assert.equal(pravesh.name, 'Pravesh Dubey');

    const others = getOtherDirectors('pravesh-dubey');
    assert.deepEqual(
      others.map((d) => d.slug),
      ['vijay-jha', 'darshan-tiwari', 'mithilesh-kumar']
    );

    assert.equal(getDirectorBySlug('unknown-director'), undefined);
  });

  it('derives real initials from each director name', () => {
    assert.equal(getDirectorInitials('Pravesh Dubey'), 'PD');
    assert.equal(getDirectorInitials('Vijay Jha'), 'VJ');
    assert.equal(getDirectorInitials('Darshan Tiwari'), 'DT');
    assert.equal(getDirectorInitials('Mithilesh Kumar'), 'MK');
  });

  it('trims first bio paragraph to <= 155 characters at a word boundary', () => {
    for (const director of getAllDirectors()) {
      const desc = getDirectorMetaDescription(director);
      assert.ok(desc.length <= 155, `${director.slug} description exceeded 155 chars`);
      assert.ok(desc.length >= 100);
      assert.ok(!desc.endsWith(' …'));
    }
  });
});
