import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  extractAdminActionTag,
  parseDirectAdminAction,
} from './admin-action-parser.ts';

describe('Property Brain Copilot admin actions', () => {
  it('parses direct user chatbot toggle commands without touching Admin Copilot', () => {
    assert.deepEqual(parseDirectAdminAction('Hide the user AI chatbot'), {
      type: 'toggle_user_chatbot',
      enabled: false,
    });
    assert.deepEqual(parseDirectAdminAction('Enable website chatbot'), {
      type: 'toggle_user_chatbot',
      enabled: true,
    });
    assert.equal(parseDirectAdminAction('Disable Property Brain Copilot'), null);
  });

  it('parses settings updates, support ticket updates, lead status updates, and project flags', () => {
    assert.deepEqual(
      parseDirectAdminAction('Change support email to support@propertyspothomes.com'),
      {
        type: 'update_global_setting',
        key: 'support_email',
        value: 'support@propertyspothomes.com',
      }
    );
    assert.deepEqual(
      parseDirectAdminAction('Mark ticket "Need RERA documents" as resolved'),
      {
        type: 'update_support_ticket',
        target: 'Need RERA documents',
        status: 'resolved',
      }
    );
    assert.deepEqual(
      parseDirectAdminAction('Mark enquiry from Ramesh Sharma as site visit scheduled'),
      {
        type: 'update_enquiry_status',
        target: 'Ramesh Sharma',
        status: 'site_visit_scheduled',
      }
    );
    assert.deepEqual(parseDirectAdminAction('Publish project DEEP SKY'), {
      type: 'update_project_flags',
      target: 'DEEP SKY',
      is_published: true,
    });
  });

  it('validates structured LLM [ADMIN_ACTION] tags strictly and strips invalid/disallowed keys', () => {
    const valid = extractAdminActionTag(
      'I have switched the user AI bot off.\n[ADMIN_ACTION:{"type":"toggle_user_chatbot","enabled":false}]'
    );
    assert.equal(valid.cleanReply, 'I have switched the user AI bot off.');
    assert.deepEqual(valid.action, { type: 'toggle_user_chatbot', enabled: false });

    const invalid = extractAdminActionTag(
      'Done.\n[ADMIN_ACTION:{"type":"update_global_setting","key":"SUPABASE_SECRET_KEY","value":"hack"}]'
    );
    assert.equal(invalid.cleanReply, 'Done.');
    assert.equal(invalid.action, null);
  });
});
