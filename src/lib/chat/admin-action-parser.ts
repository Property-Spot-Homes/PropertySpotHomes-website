import { z } from 'zod';

export const ALLOWED_GLOBAL_SETTING_KEYS = [
  'ai_chatbot_enabled',
  'ai_greeting',
  'contact_phone',
  'whatsapp_number',
  'contact_email',
  'support_email',
  'office_address',
  'business_hours',
  'hero_stat_localities',
  'hero_stat_properties',
  'copyright_text',
] as const;

export const AdminCopilotActionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('toggle_user_chatbot'),
    enabled: z.boolean(),
  }),
  z.object({
    type: z.literal('toggle_insights_section'),
    enabled: z.boolean(),
  }),
  z.object({
    type: z.literal('update_global_setting'),
    key: z.enum(ALLOWED_GLOBAL_SETTING_KEYS),
    value: z.string().trim().min(1).max(1000),
  }),
  z.object({
    type: z.literal('update_enquiry_status'),
    target: z.string().trim().min(2).max(160),
    status: z.enum(['new', 'contracted', 'site_visit_scheduled', 'closed', 'spam']),
  }),
  z.object({
    type: z.literal('update_support_ticket'),
    target: z.string().trim().min(2).max(180),
    status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
    priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
  }),
  z.object({
    type: z.literal('update_project_flags'),
    target: z.string().trim().min(2).max(160),
    is_published: z.boolean().optional(),
    is_featured: z.boolean().optional(),
  }),
  z.object({
    type: z.literal('update_property_flags'),
    target: z.string().trim().min(2).max(160),
    status: z.enum(['published', 'draft', 'sold']).optional(),
    is_featured: z.boolean().optional(),
  }),
  z.object({
    type: z.literal('create_blog_draft'),
    title: z.string().trim().min(4).max(180),
    category: z.string().trim().min(2).max(80).default('Buying Guide'),
    excerpt: z.string().trim().max(500).default(''),
    content: z.string().trim().min(20).max(20000),
  }),
]);

export type AdminCopilotAction = z.infer<typeof AdminCopilotActionSchema>;

const ACTION_TAG_REGEX = /\[ADMIN_ACTION:\s*(\{[\s\S]*?\})\s*\]/i;

/**
 * Extracts and validates an optional `[ADMIN_ACTION:{...}]` directive emitted by the model,
 * returning clean display text without internal control tags.
 */
export function extractAdminActionTag(rawReply: string): {
  cleanReply: string;
  action: AdminCopilotAction | null;
} {
  const match = rawReply.match(ACTION_TAG_REGEX);
  if (!match) {
    return { cleanReply: rawReply.trim(), action: null };
  }

  const cleanReply = rawReply.replace(ACTION_TAG_REGEX, '').trim();
  try {
    const parsedJson = JSON.parse(match[1]);
    const validated = AdminCopilotActionSchema.safeParse(parsedJson);
    if (!validated.success) {
      return { cleanReply, action: null };
    }
    return { cleanReply, action: validated.data };
  } catch {
    return { cleanReply, action: null };
  }
}

/**
 * Deterministically detects direct, unambiguous admin mutation requests from plain English
 * so simple operations succeed immediately without depending solely on LLM formatting.
 */
export function parseDirectAdminAction(message: string): AdminCopilotAction | null {
  const raw = message.trim();
  const lower = raw.toLowerCase();

  // 1. Toggle user website AI chatbot
  const mentionsBot = /\b(?:user|public|website|buyer)?\s*(?:ai\s*)?(?:chat\s*bot|chatbot|bot|assistant)\b/i.test(lower);
  if (mentionsBot && !/\b(?:admin|copilot|property brain)\b/i.test(lower)) {
    if (/\b(?:hide|disable|turn\s+off|switch\s+off|deactivate)\b/i.test(lower)) {
      return { type: 'toggle_user_chatbot', enabled: false };
    }
    if (/\b(?:show|enable|turn\s+on|switch\s+on|activate|unhide)\b/i.test(lower)) {
      return { type: 'toggle_user_chatbot', enabled: true };
    }
  }

  // 2. Toggle Price Insights section
  if (/\b(?:price\s*insights?|insights\s*section)\b/i.test(lower)) {
    if (/\b(?:hide|disable|turn\s+off|switch\s+off)\b/i.test(lower)) {
      return { type: 'toggle_insights_section', enabled: false };
    }
    if (/\b(?:show|enable|turn\s+on|switch\s+on|unhide)\b/i.test(lower)) {
      return { type: 'toggle_insights_section', enabled: true };
    }
  }

  // 3. Direct global settings email / phone / hours / greeting updates
  const settingPatterns: Array<{
    regex: RegExp;
    key: (typeof ALLOWED_GLOBAL_SETTING_KEYS)[number];
  }> = [
    {
      regex: /(?:change|set|update)\s+(?:customer\s+)?support\s+email\s+(?:to|as)\s+([^\s,;]+@[^\s,;]+\.[^\s,;]+)/i,
      key: 'support_email',
    },
    {
      regex: /(?:change|set|update)\s+(?:primary\s+|business\s+|contact\s+)?email\s+(?:to|as)\s+([^\s,;]+@[^\s,;]+\.[^\s,;]+)/i,
      key: 'contact_email',
    },
    {
      regex: /(?:change|set|update)\s+(?:contact\s+|helpline\s+)?phone(?:\s+number)?\s+(?:to|as)\s+([+\d][\d\s-]{7,18})/i,
      key: 'contact_phone',
    },
    {
      regex: /(?:change|set|update)\s+whatsapp(?:\s+number)?\s+(?:to|as)\s+([+\d][\d\s-]{7,18})/i,
      key: 'whatsapp_number',
    },
    {
      regex: /(?:change|set|update)\s+business\s+hours\s+(?:to|as)\s+["']?([^"'\n]{4,120})["']?/i,
      key: 'business_hours',
    },
    {
      regex: /(?:change|set|update)\s+(?:ai\s+)?greeting(?:\s+message)?\s+(?:to|as)\s+["']?([^"'\n]{5,500})["']?/i,
      key: 'ai_greeting',
    },
  ];

  for (const item of settingPatterns) {
    const m = raw.match(item.regex);
    if (m && m[1]) {
      const value = m[1].trim();
      const validated = AdminCopilotActionSchema.safeParse({
        type: 'update_global_setting',
        key: item.key,
        value,
      });
      if (validated.success) {
        return validated.data;
      }
    }
  }

  // 4. Support ticket status / priority updates
  const ticketStatusMatch = raw.match(
    /(?:mark|set|update|change)\s+(?:support\s+)?ticket\s+["']?(.+?)["']?\s+(?:status\s+)?(?:as|to)\s+(open|in[\s_-]?progress|resolved|closed)\b/i
  );
  if (ticketStatusMatch) {
    const normalizedStatus = ticketStatusMatch[2]
      .toLowerCase()
      .replace(/[\s-]+/g, '_') as 'open' | 'in_progress' | 'resolved' | 'closed';
    return {
      type: 'update_support_ticket',
      target: ticketStatusMatch[1].trim(),
      status: normalizedStatus,
    };
  }

  const ticketPriorityMatch = raw.match(
    /(?:set|update|change)\s+(?:support\s+)?ticket\s+["']?(.+?)["']?\s+priority\s+(?:to|as)\s+(low|normal|high|urgent)\b/i
  );
  if (ticketPriorityMatch) {
    return {
      type: 'update_support_ticket',
      target: ticketPriorityMatch[1].trim(),
      priority: ticketPriorityMatch[2].toLowerCase() as 'low' | 'normal' | 'high' | 'urgent',
    };
  }

  // 5. Lead / Enquiry status updates
  const leadMatch = raw.match(
    /(?:mark|set|update|change)\s+(?:lead|enquiry)\s+(?:from\s+|for\s+)?["']?(.+?)["']?\s+(?:status\s+)?(?:as|to)\s+(new|contracted|contacted|site[\s_-]?visit(?:\s+scheduled)?|closed|spam)\b/i
  );
  if (leadMatch) {
    const rawStatus = leadMatch[2].toLowerCase();
    let status: 'new' | 'contracted' | 'site_visit_scheduled' | 'closed' | 'spam' = 'new';
    if (rawStatus.includes('visit')) status = 'site_visit_scheduled';
    else if (rawStatus.startsWith('contact') || rawStatus === 'contracted') status = 'contracted';
    else if (rawStatus === 'closed') status = 'closed';
    else if (rawStatus === 'spam') status = 'spam';

    return {
      type: 'update_enquiry_status',
      target: leadMatch[1].trim(),
      status,
    };
  }

  // 6. Publish / unpublish / feature projects or properties
  const projMatch = raw.match(
    /^(publish|unpublish|feature|unfeature)\s+project\s+["']?(.+?)["']?$/i
  );
  if (projMatch) {
    const verb = projMatch[1].toLowerCase();
    const target = projMatch[2].trim();
    if (verb === 'publish') return { type: 'update_project_flags', target, is_published: true };
    if (verb === 'unpublish') return { type: 'update_project_flags', target, is_published: false };
    if (verb === 'feature') return { type: 'update_project_flags', target, is_featured: true };
    if (verb === 'unfeature') return { type: 'update_project_flags', target, is_featured: false };
  }

  const propMatch = raw.match(
    /^(publish|unpublish|feature|unfeature|mark\s+sold)\s+(?:property|unit|listing)\s+["']?(.+?)["']?$/i
  );
  if (propMatch) {
    const verb = propMatch[1].toLowerCase();
    const target = propMatch[2].trim();
    if (verb === 'publish') return { type: 'update_property_flags', target, status: 'published' };
    if (verb === 'unpublish') return { type: 'update_property_flags', target, status: 'draft' };
    if (verb.includes('sold')) return { type: 'update_property_flags', target, status: 'sold' };
    if (verb === 'feature') return { type: 'update_property_flags', target, is_featured: true };
    if (verb === 'unfeature') return { type: 'update_property_flags', target, is_featured: false };
  }

  return null;
}
