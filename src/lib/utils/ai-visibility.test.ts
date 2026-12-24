import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isPublicAiChatbotEnabled } from './ai-visibility.ts';

describe('isPublicAiChatbotEnabled', () => {
  it('defaults to hidden (false) when missing or false', () => {
    assert.equal(isPublicAiChatbotEnabled(undefined), false);
    assert.equal(isPublicAiChatbotEnabled(null), false);
    assert.equal(isPublicAiChatbotEnabled({}), false);
    assert.equal(isPublicAiChatbotEnabled({ ai_chatbot_enabled: 'false' }), false);
    assert.equal(isPublicAiChatbotEnabled({ ai_chatbot_enabled: '' }), false);
  });

  it('enables the widget only when explicitly set to true', () => {
    assert.equal(isPublicAiChatbotEnabled({ ai_chatbot_enabled: 'true' }), true);
    assert.equal(isPublicAiChatbotEnabled({ ai_chatbot_enabled: ' TRUE ' }), true);
  });
});
