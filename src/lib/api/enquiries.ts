'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { checkSharedRateLimit } from '@/lib/utils/rate-limit';
import { headers } from 'next/headers';
import { enquiryInputSchema, EnquiryInput } from '@/lib/validations/enquiry';
import { formatIndianPrice } from '@/lib/validations/property';
import { Enquiry } from '@/lib/types';
import { revalidatePath } from 'next/cache';

export interface EnquiryFilterParams {
  search?: string;
  status?: 'all' | 'new' | 'contracted' | 'site_visit_scheduled' | 'closed' | 'spam';
  propertyId?: string;
  sortBy?: 'created_at-desc' | 'created_at-asc';
  page?: number;
  pageSize?: number;
}

export interface PaginatedEnquiriesResult {
  enquiries: Enquiry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface EnquiryStats {
  total: number;
  newLeads: number;
  contracted: number;
  siteVisits: number;
  closed: number;
  spam: number;
}

/**
 * Safely retrieves a Supabase client for admin operations.
 * Prefers createAdminClient if SUPABASE_SECRET_KEY is present,
 * otherwise falls back to standard createClient.
 */
function getPrivilegedClient() {
  try {
    return createAdminClient();
  } catch {
    return createClient();
  }
}

/**
 * Helper to map database enquiry row with joined property relation
 */
function mapEnquiryRow(row: any): Enquiry {
  const property = row.properties || null;
  const propertyPriceDisplay = property
    ? property.price_display ||
      (property.price
        ? formatIndianPrice(Number(property.price), property.listing_type || 'sale')
        : null)
    : null;
  return {
    id: row.id,
    name: row.name,
    mobile: row.mobile,
    email: row.email,
    message: row.message,
    property_id: row.property_id,
    project_id: row.project_id ?? null,
    configuration: row.configuration ?? null,
    user_id: row.user_id,
    status: row.status,
    created_at: row.created_at,
    property_title: property?.title || null,
    property: property
      ? ({
          id: property.id,
          title: property.title,
          slug: property.slug,
          price_display: propertyPriceDisplay,
          cover_image: property.cover_image,
        } as any)
      : null,
  };
}

/**
 * Creates a new enquiry from property contact forms or general contact page.
 * Includes Zod validation, honeypot anti-spam check, and automatic user association.
 */
export async function createEnquiry(
  input: EnquiryInput
): Promise<{ success: boolean; data?: Enquiry; error?: string }> {
  try {
    // 0. Rate limit check (max 5 submissions per 5 minutes per IP)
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
    const allowed = await checkSharedRateLimit('enquiry', clientIp, 5, 5 * 60 * 1000);
    if (!allowed) {
      return {
        success: false,
        error: 'Too many enquiry requests. Please wait a few minutes and try again.',
      };
    }

    // 1. Zod validation
    const parsed = enquiryInputSchema.safeParse(input);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Invalid enquiry input';
      return { success: false, error: firstError };
    }

    const validated = parsed.data;

    // 2. Honeypot check: If bot filled website_hp, mark as spam
    const isSpam = Boolean(validated.website_hp && validated.website_hp.trim().length > 0);

    // 3. Associate authenticated user strictly from server session (never trust caller input)
    let userId: string | null = null;
    try {
      const sessionClient = createClient();
      const {
        data: { user },
      } = await sessionClient.auth.getUser();
      if (user) {
        userId = user.id;
      }
    } catch {
      // Guest submission — leave userId null
    }

    // 4. Insert into database using privileged client to ensure guest submissions succeed reliably
    const client = getPrivilegedClient();

    // Sanitize UUID fields: Postgres strictly requires 32-hex-digit UUID format or null
    const isPostgresUUID = (val?: string | null) =>
      Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim()));

    const cleanPropertyId = isPostgresUUID(validated.property_id) ? validated.property_id!.trim() : null;
    const cleanProjectId = isPostgresUUID(validated.project_id) ? validated.project_id!.trim() : null;
    const cleanConfiguration = validated.configuration?.trim() || null;
    const cleanUserId = isPostgresUUID(userId) ? userId!.trim() : null;

    const { data, error } = await client
      .from('enquiries')
      .insert({
        name: validated.name.trim(),
        mobile: validated.mobile.trim(),
        email: validated.email?.trim() || null,
        message: validated.message?.trim() || null,
        property_id: cleanPropertyId,
        project_id: cleanProjectId,
        configuration: cleanConfiguration,
        user_id: cleanUserId,
        status: isSpam ? 'spam' : 'new',
      })
      .select('*, properties(id, title, slug, price, listing_type, cover_image)')
      .single();

    if (error) {
      console.error('Error inserting enquiry:', error);
      return { success: false, error: 'Could not submit your enquiry. Please try again.' };
    }

    // 5. Revalidate relevant cache paths
    revalidatePath('/admin/enquiries');
    revalidatePath('/admin/dashboard');
    revalidatePath('/profile');

    return { success: true, data: mapEnquiryRow(data) };
  } catch (err: any) {
    console.error('Unexpected error in createEnquiry:', err);
    return { success: false, error: err.message || 'Failed to submit enquiry' };
  }
}

/**
 * Retrieves enquiries for Admin CRM with search, filtering, and pagination.
 */
export async function getEnquiries(
  params: EnquiryFilterParams = {}
): Promise<PaginatedEnquiriesResult> {
  const {
    search,
    status = 'all',
    propertyId,
    sortBy = 'created_at-desc',
    page = 1,
    pageSize = 20,
  } = params;

  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) {
      console.warn('[enquiries] Unauthorized getEnquiries call:', authErr);
      return {
        enquiries: [],
        total: 0,
        page,
        pageSize,
        totalPages: 0,
      };
    }

    let query = client
      .from('enquiries')
      .select('*, properties(id, title, slug, price, listing_type, cover_image)', {
        count: 'exact',
      });

    // Filter by status
    if (status && status !== 'all') {
      query = query.eq('status', status as any);
    }

    // Filter by property
    if (propertyId) {
      query = query.eq('property_id', propertyId);
    }

    // Filter by search term (name, mobile, email)
    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      query = query.or(`name.ilike.${term},mobile.ilike.${term},email.ilike.${term}`);
    }

    // Sort order
    const isAscending = sortBy === 'created_at-asc';
    query = query.order('created_at', { ascending: isAscending });

    // Pagination
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    query = query.range(from, to);

    const { data, count, error } = await query;

    if (error) {
      console.error('Error fetching enquiries:', error);
      return {
        enquiries: [],
        total: 0,
        page,
        pageSize,
        totalPages: 0,
      };
    }

    const total = count || 0;
    const totalPages = Math.ceil(total / pageSize);
    const enquiries = (data || []).map(mapEnquiryRow);

    return {
      enquiries,
      total,
      page,
      pageSize,
      totalPages,
    };
  } catch (err) {
    console.error('Unexpected error in getEnquiries:', err);
    return {
      enquiries: [],
      total: 0,
      page,
      pageSize,
      totalPages: 0,
    };
  }
}

/**
 * Updates an enquiry lifecycle status (Admin CRM operation).
 */
export async function updateEnquiryStatus(
  id: string,
  newStatus: Enquiry['status']
): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) {
      return { success: false, error: authErr || 'Unauthorized' };
    }

    const { error } = await client
      .from('enquiries')
      .update({ status: newStatus })
      .eq('id', id);

    if (error) {
      console.error('Error updating enquiry status:', error);
      return { success: false, error: error.message };
    }

    revalidatePath('/admin/enquiries');
    revalidatePath('/admin/dashboard');
    revalidatePath('/profile');

    return { success: true };
  } catch (err: any) {
    console.error('Unexpected error in updateEnquiryStatus:', err);
    return { success: false, error: err.message || 'Failed to update status' };
  }
}

/**
 * Fetches user-specific enquiries for the Buyer Dashboard (/profile).
 * Always derives user identity from the authenticated server session (never trusts client params)
 * and strictly excludes spam records.
 */
export async function getUserEnquiries(): Promise<Enquiry[]> {
  try {
    const sessionClient = createClient();
    const {
      data: { user },
      error: userErr,
    } = await sessionClient.auth.getUser();

    if (userErr || !user) {
      return [];
    }

    const targetUserId = user.id;
    const targetEmail = user.email ?? null;

    // Use privileged client only for the verified session owner's user_id/email
    const client = getPrivilegedClient();

    let query = client
      .from('enquiries')
      .select('*, properties(id, title, slug, price, listing_type, cover_image)')
      .neq('status', 'spam');

    if (targetEmail) {
      query = query.or(`user_id.eq.${targetUserId},email.eq.${targetEmail}`);
    } else {
      query = query.eq('user_id', targetUserId);
    }

    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching user enquiries:', error);
      return [];
    }

    return (data || []).map(mapEnquiryRow);
  } catch (err) {
    console.error('Unexpected error in getUserEnquiries:', err);
    return [];
  }
}

/**
 * Aggregates enquiry statistics for Admin Dashboard metric cards.
 */
export async function getEnquiryStats(): Promise<EnquiryStats> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) {
      console.warn('[enquiries] Unauthorized getEnquiryStats call:', authErr);
      return {
        total: 0,
        newLeads: 0,
        contracted: 0,
        siteVisits: 0,
        closed: 0,
        spam: 0,
      };
    }

    const { data, error } = await client.from('enquiries').select('status');

    if (error || !data) {
      return {
        total: 0,
        newLeads: 0,
        contracted: 0,
        siteVisits: 0,
        closed: 0,
        spam: 0,
      };
    }

    let newLeads = 0;
    let contracted = 0;
    let siteVisits = 0;
    let closed = 0;
    let spam = 0;

    for (const item of data) {
      if (item.status === 'new') newLeads++;
      else if (item.status === 'contracted') contracted++;
      else if (item.status === 'site_visit_scheduled') siteVisits++;
      else if (item.status === 'closed') closed++;
      else if (item.status === 'spam') spam++;
    }

    return {
      total: data.length,
      newLeads,
      contracted,
      siteVisits,
      closed,
      spam,
    };
  } catch (err) {
    console.error('Unexpected error in getEnquiryStats:', err);
    return {
      total: 0,
      newLeads: 0,
      contracted: 0,
      siteVisits: 0,
      closed: 0,
      spam: 0,
    };
  }
}
