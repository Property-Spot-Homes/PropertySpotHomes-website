import type { SupabaseClient } from '@supabase/supabase-js';
import { revalidatePath, revalidateTag } from 'next/cache';
import { revalidatePublicAndInsightsPaths } from '../api/revalidate-public';
import { slugify } from '../utils/media-naming';
import type { AdminCopilotAction } from './admin-action-parser';

export {
  ALLOWED_GLOBAL_SETTING_KEYS,
  AdminCopilotActionSchema,
  extractAdminActionTag,
  parseDirectAdminAction,
  type AdminCopilotAction,
} from './admin-action-parser';

export interface AdminActionExecutionResult {
  executed: boolean;
  summary: string;
  linkHref?: string;
  linkLabel?: string;
}

function safeRevalidate(fn: () => void) {
  try {
    fn();
  } catch {
    // Non-Next context
  }
}

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Executes a strictly validated, admin-only mutation requested via Property Brain Copilot.
 * Refuses ambiguous targets without silent guessing and always reports exact database updates.
 */
export async function executeAdminCopilotAction(
  action: AdminCopilotAction,
  supabaseAdmin: SupabaseClient
): Promise<AdminActionExecutionResult> {
  switch (action.type) {
    case 'toggle_user_chatbot': {
      const value = action.enabled ? 'true' : 'false';
      const { error } = await (supabaseAdmin as any)
        .from('global_settings')
        .upsert(
          { key: 'ai_chatbot_enabled', value, updated_at: new Date().toISOString() },
          { onConflict: 'key' }
        );
      if (error) {
        return { executed: false, summary: `Failed to update user AI bot toggle: ${error.message}` };
      }
      safeRevalidate(() => {
        revalidateTag('global-settings');
        revalidatePath('/', 'layout');
        revalidatePath('/admin/pages');
        revalidatePath('/admin/site-settings');
      });
      return {
        executed: true,
        summary: `User Website AI Chatbot is now **${action.enabled ? 'Visible to Users' : 'Hidden from Users'}** across public & buyer pages.`,
        linkHref: '/admin/pages',
        linkLabel: 'Verify in Pages Management',
      };
    }

    case 'toggle_insights_section': {
      const { error } = await (supabaseAdmin as any)
        .from('insights_settings')
        .update({ is_section_enabled: action.enabled, updated_at: new Date().toISOString() })
        .eq('id', 'default');
      if (error) {
        return { executed: false, summary: `Failed to toggle Price Insights visibility: ${error.message}` };
      }
      safeRevalidate(() => {
        revalidatePublicAndInsightsPaths({});
        revalidatePath('/admin/pages/insights');
      });
      return {
        executed: true,
        summary: `Price Insights section is now **${action.enabled ? 'Enabled' : 'Hidden'}** on public pages.`,
        linkHref: '/admin/pages/insights',
        linkLabel: 'Verify in Insights Settings',
      };
    }

    case 'update_global_setting': {
      if ((action.key === 'contact_email' || action.key === 'support_email') && !EMAIL_RX.test(action.value)) {
        return { executed: false, summary: `Cannot update ${action.key}: "${action.value}" is not a valid email address.` };
      }
      const { error } = await (supabaseAdmin as any)
        .from('global_settings')
        .upsert(
          { key: action.key, value: action.value, updated_at: new Date().toISOString() },
          { onConflict: 'key' }
        );
      if (error) {
        return { executed: false, summary: `Failed to update ${action.key}: ${error.message}` };
      }
      safeRevalidate(() => {
        revalidateTag('global-settings');
        revalidateTag('cms-pages');
        revalidatePath('/', 'layout');
        revalidatePath('/contact');
        revalidatePath('/support');
        revalidatePath('/admin/site-settings');
        revalidatePath('/admin/pages');
      });
      return {
        executed: true,
        summary: `Updated **${action.key}** to \`${action.value}\` in Supabase settings.`,
        linkHref: '/admin/site-settings',
        linkLabel: 'Open Site Settings',
      };
    }

    case 'update_enquiry_status': {
      const target = action.target.trim();
      const q = UUID_RX.test(target)
        ? await supabaseAdmin.from('enquiries').select('id, name, mobile, email, status').eq('id', target)
        : await supabaseAdmin
            .from('enquiries')
            .select('id, name, mobile, email, status')
            .or(`name.ilike.%${target}%,mobile.ilike.%${target}%,email.ilike.%${target}%`)
            .order('created_at', { ascending: false })
            .limit(5);

      const matches = (q.data ?? []) as Array<{ id: string; name: string; mobile: string; status: string }>;
      if (matches.length === 0) {
        return {
          executed: false,
          summary: `No enquiry matched **"${target}"**. Check the exact customer name, phone, or ID.`,
          linkHref: '/admin/enquiries',
          linkLabel: 'Open Enquiries',
        };
      }
      if (matches.length > 1) {
        const list = matches
          .map((m, idx) => `${idx + 1}. **${m.name}** (${m.mobile}) — ID: \`${m.id}\` [${m.status}]`)
          .join('\n');
        return {
          executed: false,
          summary: `Multiple enquiries matched **"${target}"**. Please re-run using the exact ID or phone number:\n${list}`,
          linkHref: '/admin/enquiries',
          linkLabel: 'Open Enquiries',
        };
      }

      const row = matches[0];
      const { error } = await (supabaseAdmin as any)
        .from('enquiries')
        .update({ status: action.status })
        .eq('id', row.id);
      if (error) {
        return { executed: false, summary: `Failed to update enquiry: ${error.message}` };
      }
      safeRevalidate(() => revalidatePath('/admin/enquiries'));
      return {
        executed: true,
        summary: `Updated enquiry for **${row.name}** (${row.mobile}) from \`${row.status}\` to **${action.status}**.`,
        linkHref: '/admin/enquiries',
        linkLabel: 'View Enquiries',
      };
    }

    case 'update_support_ticket': {
      if (!action.status && !action.priority) {
        return { executed: false, summary: 'Specify either a new status or priority for the support ticket.' };
      }
      const target = action.target.trim();
      const q = UUID_RX.test(target)
        ? await (supabaseAdmin as any).from('support_tickets').select('id, subject, name, email, status, priority').eq('id', target)
        : await (supabaseAdmin as any)
            .from('support_tickets')
            .select('id, subject, name, email, status, priority')
            .or(`subject.ilike.%${target}%,name.ilike.%${target}%,email.ilike.%${target}%`)
            .order('created_at', { ascending: false })
            .limit(5);

      const matches = (q.data ?? []) as Array<{ id: string; subject: string; name: string; status: string; priority: string }>;
      if (matches.length === 0) {
        return {
          executed: false,
          summary: `No support ticket matched **"${target}"**.`,
          linkHref: '/admin/support',
          linkLabel: 'Open Support Tickets',
        };
      }
      if (matches.length > 1) {
        const list = matches
          .map((t, idx) => `${idx + 1}. **${t.subject}** by ${t.name} — ID: \`${t.id}\` [${t.status}]`)
          .join('\n');
        return {
          executed: false,
          summary: `Multiple support tickets matched **"${target}"**. Specify the exact ticket ID:\n${list}`,
          linkHref: '/admin/support',
          linkLabel: 'Open Support Tickets',
        };
      }

      const row = matches[0];
      const patch: Record<string, string> = { updated_at: new Date().toISOString() };
      if (action.status) patch.status = action.status;
      if (action.priority) patch.priority = action.priority;

      const { error } = await (supabaseAdmin as any)
        .from('support_tickets')
        .update(patch)
        .eq('id', row.id);
      if (error) {
        return { executed: false, summary: `Failed to update support ticket: ${error.message}` };
      }
      safeRevalidate(() => {
        revalidatePath('/admin/support');
        revalidatePath('/support');
      });
      return {
        executed: true,
        summary: `Updated support ticket **"${row.subject}"** (${action.status ? `status: **${action.status}**` : ''}${action.status && action.priority ? ', ' : ''}${action.priority ? `priority: **${action.priority}**` : ''}).`,
        linkHref: '/admin/support',
        linkLabel: 'View Support Queue',
      };
    }

    case 'update_project_flags': {
      if (action.is_published === undefined && action.is_featured === undefined) {
        return { executed: false, summary: 'Specify publish/unpublish or feature/unfeature for the project.' };
      }
      const target = action.target.trim();
      const q = UUID_RX.test(target)
        ? await supabaseAdmin.from('projects').select('id, name, slug, locality_slug, is_published, is_featured').eq('id', target)
        : await supabaseAdmin
            .from('projects')
            .select('id, name, slug, locality_slug, is_published, is_featured')
            .or(`slug.eq.${slugify(target)},name.ilike.%${target}%`)
            .limit(5);

      const rows = (q.data ?? []) as Array<{
        id: string;
        name: string;
        slug: string;
        locality_slug: string;
        is_published: boolean;
        is_featured: boolean;
      }>;
      const exactMatch =
        rows.find(
          (r) => r.name.toLowerCase() === target.toLowerCase() || r.slug.toLowerCase() === target.toLowerCase()
        ) ?? (rows.length === 1 ? rows[0] : null);

      if (rows.length === 0) {
        return {
          executed: false,
          summary: `No project matched **"${target}"**.`,
          linkHref: '/admin/projects',
          linkLabel: 'Open Projects',
        };
      }
      if (!exactMatch) {
        const list = rows.map((r, i) => `${i + 1}. **${r.name}** (\`${r.slug}\`)`).join('\n');
        return {
          executed: false,
          summary: `Multiple projects matched **"${target}"**. Specify the exact name:\n${list}`,
          linkHref: '/admin/projects',
          linkLabel: 'Open Projects',
        };
      }

      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (action.is_published !== undefined) patch.is_published = action.is_published;
      if (action.is_featured !== undefined) patch.is_featured = action.is_featured;

      const { error } = await (supabaseAdmin as any).from('projects').update(patch).eq('id', exactMatch.id);
      if (error) {
        return { executed: false, summary: `Failed to update project: ${error.message}` };
      }
      safeRevalidate(() => {
        revalidatePublicAndInsightsPaths({
          localitySlugs: [exactMatch.locality_slug],
          projectSlugs: [exactMatch.slug],
        });
        revalidatePath('/admin/projects');
      });
      return {
        executed: true,
        summary: `Updated project **${exactMatch.name}** (${action.is_published !== undefined ? (action.is_published ? 'Published' : 'Unpublished/Draft') : ''}${action.is_published !== undefined && action.is_featured !== undefined ? ', ' : ''}${action.is_featured !== undefined ? (action.is_featured ? 'Featured' : 'Not Featured') : ''}).`,
        linkHref: `/admin/projects/${exactMatch.id}`,
        linkLabel: 'Edit Project',
      };
    }

    case 'update_property_flags': {
      if (action.status === undefined && action.is_featured === undefined) {
        return { executed: false, summary: 'Specify a property status or featured flag.' };
      }
      const target = action.target.trim();
      const q = UUID_RX.test(target)
        ? await supabaseAdmin.from('properties').select('id, title, slug, status, is_featured').eq('id', target)
        : await supabaseAdmin
            .from('properties')
            .select('id, title, slug, status, is_featured')
            .or(`slug.eq.${slugify(target)},title.ilike.%${target}%`)
            .limit(5);

      const rows = (q.data ?? []) as Array<{
        id: string;
        title: string;
        slug: string;
        status: string;
        is_featured: boolean;
      }>;
      const exactMatch =
        rows.find(
          (r) => r.title.toLowerCase() === target.toLowerCase() || r.slug.toLowerCase() === target.toLowerCase()
        ) ?? (rows.length === 1 ? rows[0] : null);

      if (rows.length === 0) {
        return {
          executed: false,
          summary: `No property unit matched **"${target}"**.`,
          linkHref: '/admin/properties',
          linkLabel: 'Open Properties',
        };
      }
      if (!exactMatch) {
        const list = rows.map((r, i) => `${i + 1}. **${r.title}** (\`${r.slug}\`)`).join('\n');
        return {
          executed: false,
          summary: `Multiple properties matched **"${target}"**. Specify the exact title:\n${list}`,
          linkHref: '/admin/properties',
          linkLabel: 'Open Properties',
        };
      }

      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (action.status !== undefined) patch.status = action.status;
      if (action.is_featured !== undefined) patch.is_featured = action.is_featured;

      const { error } = await (supabaseAdmin as any).from('properties').update(patch).eq('id', exactMatch.id);
      if (error) {
        return { executed: false, summary: `Failed to update property: ${error.message}` };
      }
      safeRevalidate(() => {
        revalidatePublicAndInsightsPaths({ propertySlugs: [exactMatch.slug] });
        revalidatePath('/admin/properties');
      });
      return {
        executed: true,
        summary: `Updated property **${exactMatch.title}** (${action.status ? `status: **${action.status}**` : ''}${action.status && action.is_featured !== undefined ? ', ' : ''}${action.is_featured !== undefined ? (action.is_featured ? 'Featured' : 'Not Featured') : ''}).`,
        linkHref: `/admin/properties/${exactMatch.id}`,
        linkLabel: 'Edit Property',
      };
    }

    case 'create_blog_draft': {
      const baseSlug = slugify(action.title) || `draft-${Date.now()}`;
      const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
      const words = action.content.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
      const readTime = Math.max(2, Math.ceil(words / 180));

      const { data, error } = await (supabaseAdmin as any)
        .from('blog_posts')
        .insert({
          title: action.title,
          slug: uniqueSlug,
          category: action.category || 'Buying Guide',
          excerpt: action.excerpt || action.title,
          content: action.content,
          read_time: readTime,
          author: 'Property Spot Homes Team',
          published: false,
          tags: [],
        })
        .select('id, title, slug')
        .single();

      if (error) {
        return { executed: false, summary: `Failed to save draft blog: ${error.message}` };
      }
      safeRevalidate(() => revalidatePath('/admin/blog'));
      return {
        executed: true,
        summary: `Saved draft blog article **"${data?.title || action.title}"** (\`published: false\`) in Supabase.`,
        linkHref: '/admin/blog',
        linkLabel: 'Review & Publish in Blog Admin',
      };
    }
  }
}
