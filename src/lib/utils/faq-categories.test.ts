import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  faqAnswerToPlainText,
  groupFaqsByCategory,
  parseFaqAnswerSegments,
  resolveFaqCategory,
} from './faq-categories.ts';

describe('faq-categories helpers', () => {
  it('classifies existing 27 FAQs into 7 structured categories when DB category is absent', () => {
    assert.equal(
      resolveFaqCategory({ sort_order: 3, question: 'Is Property Spot Homes RERA Compliant?', category: null }),
      'About Property Spot'
    );
    assert.equal(
      resolveFaqCategory({ sort_order: 17, question: 'Do you provide assistance for NRI property buyers?', category: null }),
      'Investment & NRI'
    );
    assert.equal(
      resolveFaqCategory({ sort_order: 25, question: 'How can I contact Property Spot?', category: null }),
      'Contact & Customer Support'
    );
    assert.equal(
      resolveFaqCategory({ sort_order: 99, question: 'Custom item', category: 'Investment & NRI' }),
      'Investment & NRI'
    );
  });

  it('groups FAQs into ordered category sections with non-empty buckets', () => {
    const sections = groupFaqsByCategory([
      { id: '2', question: 'How can I contact Property Spot?', answer: 'Call us.', sort_order: 25, is_visible: true },
      { id: '1', question: 'What is Property Spot Homes Private Limited?', answer: 'Real estate consultancy.', sort_order: 1, is_visible: true },
    ]);
    assert.equal(sections.length, 2);
    assert.equal(sections[0].slug, 'faq-about-property-spot');
    assert.equal(sections[1].slug, 'faq-contact-and-customer-support');
  });

  it('parses markdown links and converts answers cleanly to plain text for JSON-LD', () => {
    const raw = 'Check the [MahaRERA website](https://maharera.maharashtra.gov.in/) before booking.';
    const segments = parseFaqAnswerSegments(raw);
    assert.equal(segments.length, 3);
    assert.deepEqual(segments[1], {
      type: 'link',
      text: 'MahaRERA website',
      href: 'https://maharera.maharashtra.gov.in/',
    });
    assert.equal(
      faqAnswerToPlainText(raw),
      'Check the MahaRERA website (https://maharera.maharashtra.gov.in/) before booking.'
    );
  });
});
