import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isSafeHtmlUrl, sanitizeBlogHtml } from './sanitize-html.ts';

describe('sanitizeBlogHtml', () => {
  it('preserves safe editorial HTML tags and formatting', () => {
    const input =
      '<h2>Why Virar West?</h2><p>Great <strong>value</strong> and <a href="https://propertyspothomes.com/buy" target="_blank">listings</a>.</p><ul><li>Near station</li></ul>';
    const out = sanitizeBlogHtml(input);
    assert.ok(out.includes('<h2>Why Virar West?</h2>'));
    assert.ok(out.includes('<strong>value</strong>'));
    assert.ok(out.includes('rel="noopener noreferrer"'));
    assert.ok(out.includes('<ul><li>Near station</li></ul>'));
  });

  it('strips script, iframe, svg, style blocks and event handlers', () => {
    const malicious =
      '<p onclick="alert(1)">Hello</p><script>alert("xss")</script><img src="https://example.com/a.jpg" onerror="fetch(\'https://evil.com\')" alt="Home"><svg onload="alert(2)"><circle /></svg><iframe src="https://evil.com"></iframe>';
    const out = sanitizeBlogHtml(malicious);
    assert.equal(out.includes('<script'), false);
    assert.equal(out.includes('onclick'), false);
    assert.equal(out.includes('onerror'), false);
    assert.equal(out.includes('<svg'), false);
    assert.equal(out.includes('<iframe'), false);
    assert.ok(out.includes('<p>Hello</p>'));
    assert.ok(out.includes('<img src="https://example.com/a.jpg" alt="Home">'));
  });

  it('blocks javascript:, data:, and protocol-relative URLs', () => {
    assert.equal(isSafeHtmlUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHtmlUrl('data:text/html,<script>alert(1)</script>'), false);
    assert.equal(isSafeHtmlUrl('//evil.com/phish'), false);
    assert.equal(isSafeHtmlUrl('/buy?locality=virar-west'), true);
    assert.equal(isSafeHtmlUrl('https://propertyspothomes.com'), true);

    const out = sanitizeBlogHtml('<a href="javascript:alert(1)">Click</a>');
    assert.equal(out, '<a>Click</a>');
  });

  it('adds fallback alt text to inline img elements when alt is omitted and fallback is provided', () => {
    const out = sanitizeBlogHtml(
      '<img src="https://example.com/photo.jpg"><img src="https://example.com/ok.jpg" alt="Existing">',
      'Virar West Corridor View'
    );
    assert.ok(out.includes('<img src="https://example.com/photo.jpg" alt="Virar West Corridor View">'));
    assert.ok(out.includes('<img src="https://example.com/ok.jpg" alt="Existing">'));
  });
});
