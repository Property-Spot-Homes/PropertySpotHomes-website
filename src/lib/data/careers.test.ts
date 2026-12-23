import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MOCK_JOBS } from './careers.ts';
import {
  detectResumeFileType,
  formatResumeSize,
  slugifyJobTitle,
} from '../utils/career-upload.ts';

describe('careers official job postings', () => {
  it('defines Senior Sales Executive and Marketing Executive with complete details and Nalasopara West office info', () => {
    const titles = MOCK_JOBS.map((job) => job.title);
    assert.deepEqual(titles, ['Senior Sales Executive', 'Marketing Executive']);

    for (const job of MOCK_JOBS) {
      assert.equal(job.location, 'Nalasopara West, Palghar');
      assert.ok(job.description.includes('Job Description'), `${job.title} should include Job Description`);
      assert.ok(
        job.description.includes('Roles & Responsibilities'),
        `${job.title} should include Roles & Responsibilities`
      );
      assert.ok(job.description.includes('Salary & Benefits'), `${job.title} should include Salary & Benefits`);
      assert.ok(
        job.description.includes('official@propertyspothomes.com'),
        `${job.title} should include official@propertyspothomes.com`
      );
      assert.ok(job.description.includes('+91 72197 65947'), `${job.title} should include WhatsApp/Phone`);
      assert.ok(job.description.includes('401203'), `${job.title} should include Midtown office pincode`);
      assert.ok(job.requirements && job.requirements.length >= 6, `${job.title} should include full requirements`);
    }
  });

  it('validates PDF and image magic bytes strictly for resume uploads', () => {
    const pdfBytes = Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0, 0, 0, 0]);
    const pngBytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const jpgBytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const fakeScript = Uint8Array.from(Buffer.from('<script>alert(1)</script>'));

    assert.deepEqual(detectResumeFileType(pdfBytes), { mime: 'application/pdf', ext: 'pdf' });
    assert.deepEqual(detectResumeFileType(pngBytes), { mime: 'image/png', ext: 'png' });
    assert.deepEqual(detectResumeFileType(jpgBytes), { mime: 'image/jpeg', ext: 'jpg' });
    assert.equal(detectResumeFileType(fakeScript), null);
    assert.equal(slugifyJobTitle('Senior Sales Executive'), 'senior-sales-executive');
    assert.equal(formatResumeSize(1536), '2 KB');
  });
});
