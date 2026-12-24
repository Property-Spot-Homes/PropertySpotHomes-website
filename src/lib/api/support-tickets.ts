'use server';

import { z } from 'zod';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { checkSharedRateLimit } from '@/lib/utils/rate-limit';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface SupportTicket {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: TicketStatus;
  priority: TicketPriority;
  created_at: string;
  updated_at: string;
}

function getPrivilegedClient() {
  try {
    return createAdminClient();
  } catch {
    return createClient();
  }
}

/**
 * Fetch support tickets submitted by the currently logged-in user (scoped strictly to session email).
 */
export async function getUserSupportTickets(): Promise<SupportTicket[]> {
  try {
    const sessionClient = createClient();
    const {
      data: { user },
      error: authErr,
    } = await sessionClient.auth.getUser();

    if (authErr || !user?.email) {
      return [];
    }

    const client = getPrivilegedClient();
    const { data, error } = await (client as any)
      .from('support_tickets')
      .select('*')
      .ilike('email', user.email.trim())
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[support-tickets] getUserSupportTickets error:', error.message);
      return [];
    }

    return (data ?? []) as SupportTicket[];
  } catch (err) {
    console.error('[support-tickets] unexpected getUserSupportTickets error:', err);
    return [];
  }
}

/**
 * Fetch all support tickets (for Admin /admin/support).
 */
export async function getSupportTickets(): Promise<SupportTicket[]> {
  try {
    const { supabase: client } = await getAuthenticatedAdminClient();
    if (!client) return [];
    const { data, error } = await (client as any)
      .from('support_tickets')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[support-tickets] getSupportTickets error:', error.message);
      return [];
    }

    return (data ?? []) as SupportTicket[];
  } catch (err) {
    console.error('[support-tickets] unexpected getSupportTickets error:', err);
    return [];
  }
}

const supportTicketInputSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Please enter a valid email address').max(150),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(180),
  message: z.string().trim().min(5, 'Description is required').max(3000),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
});

/**
 * Submit a new support ticket.
 */
export async function createSupportTicket(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
  priority?: TicketPriority;
}): Promise<{ success: boolean; data?: SupportTicket; error?: string }> {
  try {
    let clientIp = 'anonymous';
    try {
      const hdrs = await headers();
      clientIp =
        hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        hdrs.get('x-real-ip')?.trim() ||
        'anonymous';
    } catch {
      // Ignore outside request context
    }
    const allowed = await checkSharedRateLimit('support', clientIp, 5, 5 * 60 * 1000);
    if (!allowed) {
      return {
        success: false,
        error: 'Too many support requests. Please wait a few minutes and try again.',
      };
    }

    const parsed = supportTicketInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || 'Invalid support ticket input.',
      };
    }

    // Only allow custom priority levels when invoked by an authenticated admin
    const adminCheck = await getAuthenticatedAdminClient();
    const resolvedPriority: TicketPriority = adminCheck.supabase
      ? parsed.data.priority ?? 'normal'
      : 'normal';

    const client = getPrivilegedClient();
    const { data, error } = await (client as any)
      .from('support_tickets')
      .insert({
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
        priority: resolvedPriority,
        status: 'open',
      })
      .select()
      .single();

    if (error) {
      console.error('[support-tickets] createSupportTicket error:', error.message);
      return { success: false, error: 'Failed to submit support ticket.' };
    }

    revalidatePath('/admin/support');
    revalidatePath('/support');
    revalidatePath('/profile');
    return { success: true, data: data as SupportTicket };
  } catch (err: any) {
    console.error('[support-tickets] unexpected createSupportTicket error:', err);
    return { success: false, error: 'Failed to submit support ticket.' };
  }
}

/**
 * Update a ticket's status or priority.
 */
export async function updateSupportTicket(
  id: string,
  updates: { status?: TicketStatus; priority?: TicketPriority }
): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const { error } = await (client as any)
      .from('support_tickets')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      console.error('[support-tickets] updateSupportTicket error:', error.message);
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/support');
    revalidatePath('/support');
    revalidatePath('/profile');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to update ticket.' };
  }
}

/**
 * Delete a support ticket by ID.
 */
export async function deleteSupportTicket(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const { error } = await (client as any)
      .from('support_tickets')
      .delete()
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/support');
    revalidatePath('/support');
    revalidatePath('/profile');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to delete ticket.' };
  }
}

