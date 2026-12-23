'use server';

import { getAuthenticatedAdminClient } from './admin-auth-guard';

export type AdminAlertCategory =
  | 'lead_new'
  | 'lead_overdue'
  | 'support_ticket'
  | 'draft_project'
  | 'draft_property'
  | 'draft_blog';

export type AdminAlertSeverity = 'urgent' | 'warning' | 'info';

export interface AdminAlertItem {
  id: string;
  category: AdminAlertCategory;
  severity: AdminAlertSeverity;
  title: string;
  description: string;
  href: string;
  createdAt: string;
  unread: boolean;
}

export interface AdminNotificationsResult {
  alerts: AdminAlertItem[];
  counts: {
    newLeads: number;
    overdueLeads: number;
    openTickets: number;
    draftProjects: number;
    draftProperties: number;
    draftBlogs: number;
  };
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

/**
 * Aggregates all actionable admin alerts across leads, support tickets,
 * and unpublished drafts so the admin bell reflects every situation.
 */
export async function getAdminNotifications(): Promise<AdminNotificationsResult> {
  const empty: AdminNotificationsResult = {
    alerts: [],
    counts: {
      newLeads: 0,
      overdueLeads: 0,
      openTickets: 0,
      draftProjects: 0,
      draftProperties: 0,
      draftBlogs: 0,
    },
  };

  const { supabase } = await getAuthenticatedAdminClient();
  if (!supabase) return empty;

  const [
    { data: newEnquiries },
    { data: recentEnquiries },
    { data: openTickets },
    { data: draftProjects },
    { data: draftProperties },
    { data: draftBlogs },
  ] = await Promise.all([
    supabase
      .from('enquiries')
      .select('id, name, phone, property_title, configuration, status, created_at')
      .eq('status', 'new')
      .order('created_at', { ascending: false })
      .limit(15),
    supabase
      .from('enquiries')
      .select('id, name, property_title, status, created_at')
      .neq('status', 'new')
      .order('created_at', { ascending: false })
      .limit(3),
    (supabase as any)
      .from('support_tickets')
      .select('id, name, subject, priority, status, created_at')
      .in('status', ['open', 'in_progress'])
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('projects')
      .select('id, name, updated_at, created_at')
      .eq('is_published', false)
      .order('updated_at', { ascending: false })
      .limit(5),
    supabase
      .from('properties')
      .select('id, title, updated_at, created_at')
      .eq('status', 'draft')
      .is('project_id', null)
      .order('updated_at', { ascending: false })
      .limit(5),
    supabase
      .from('blog_posts')
      .select('id, title, updated_at, created_at')
      .eq('is_published', false)
      .order('updated_at', { ascending: false })
      .limit(5),
  ]);

  const now = Date.now();
  const alerts: AdminAlertItem[] = [];
  let overdueLeads = 0;

  for (const enq of newEnquiries ?? []) {
    const createdMs = new Date(enq.created_at).getTime();
    const isOverdue = Number.isFinite(createdMs) && now - createdMs >= TWENTY_FOUR_HOURS_MS;
    if (isOverdue) overdueLeads += 1;

    const targetLabel = [enq.property_title, enq.configuration].filter(Boolean).join(' • ');
    alerts.push({
      id: `enq-${enq.id}`,
      category: isOverdue ? 'lead_overdue' : 'lead_new',
      severity: isOverdue ? 'urgent' : 'warning',
      title: isOverdue
        ? `Overdue lead: ${enq.name || 'Website Visitor'}`
        : `New enquiry from ${enq.name || 'Website Visitor'}`,
      description: targetLabel || enq.phone || 'Needs initial follow-up',
      href: '/admin/enquiries',
      createdAt: enq.created_at,
      unread: true,
    });
  }

  for (const ticket of openTickets ?? []) {
    const isUrgent = ticket.priority === 'urgent' || ticket.priority === 'high';
    alerts.push({
      id: `ticket-${ticket.id}`,
      category: 'support_ticket',
      severity: isUrgent ? 'urgent' : 'warning',
      title: `Support ticket: ${ticket.subject || 'New request'}`,
      description: `From ${ticket.name || 'User'} • ${ticket.priority} priority (${ticket.status.replace('_', ' ')})`,
      href: '/admin/support',
      createdAt: ticket.created_at,
      unread: true,
    });
  }

  for (const proj of draftProjects ?? []) {
    alerts.push({
      id: `proj-${proj.id}`,
      category: 'draft_project',
      severity: 'info',
      title: `Unpublished project: ${proj.name || 'Untitled Project'}`,
      description: 'Saved as draft — publish when ready to go live',
      href: `/admin/projects/${proj.id}`,
      createdAt: proj.updated_at || proj.created_at,
      unread: true,
    });
  }

  for (const prop of draftProperties ?? []) {
    alerts.push({
      id: `prop-${prop.id}`,
      category: 'draft_property',
      severity: 'info',
      title: `Draft listing: ${prop.title || 'Untitled Property'}`,
      description: 'Standalone listing is hidden from public',
      href: `/admin/properties/${prop.id}`,
      createdAt: prop.updated_at || prop.created_at,
      unread: true,
    });
  }

  for (const post of draftBlogs ?? []) {
    alerts.push({
      id: `blog-${post.id}`,
      category: 'draft_blog',
      severity: 'info',
      title: `Draft blog post: ${post.title || 'Untitled Post'}`,
      description: 'Ready for review and publishing',
      href: '/admin/blog',
      createdAt: post.updated_at || post.created_at,
      unread: true,
    });
  }

  // Include up to 3 recent handled enquiries as read history if alerts are sparse
  if (alerts.length < 5) {
    for (const enq of recentEnquiries ?? []) {
      alerts.push({
        id: `enq-hist-${enq.id}`,
        category: 'lead_new',
        severity: 'info',
        title: `Enquiry from ${enq.name || 'Website Visitor'} (${enq.status})`,
        description: enq.property_title || 'Handled lead',
        href: '/admin/enquiries',
        createdAt: enq.created_at,
        unread: false,
      });
    }
  }

  // Sort: urgent first, then warning, then info, then newest timestamp
  const severityRank: Record<AdminAlertSeverity, number> = {
    urgent: 0,
    warning: 1,
    info: 2,
  };
  alerts.sort((a, b) => {
    if (a.unread !== b.unread) return a.unread ? -1 : 1;
    const rankDiff = severityRank[a.severity] - severityRank[b.severity];
    if (rankDiff !== 0) return rankDiff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return {
    alerts,
    counts: {
      newLeads: (newEnquiries ?? []).length,
      overdueLeads,
      openTickets: (openTickets ?? []).length,
      draftProjects: (draftProjects ?? []).length,
      draftProperties: (draftProperties ?? []).length,
      draftBlogs: (draftBlogs ?? []).length,
    },
  };
}
