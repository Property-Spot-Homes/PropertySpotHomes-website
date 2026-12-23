'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getOptionalPublicClient } from '@/utils/supabase/public';
import { MOCK_JOBS } from '@/lib/data/careers';
import { slugifyJobTitle } from '@/lib/utils/career-upload';

export type JobType = 'Full-time' | 'Part-time' | 'Contract' | 'Internship';

export type JobApplicationStatus = 'new' | 'reviewing' | 'shortlisted' | 'rejected' | 'hired';

export type JobApplicationRecord = {
  id: string;
  job_id: string | null;
  job_title: string;
  department: string | null;
  applicant_name: string;
  email: string;
  phone: string;
  resume_url: string | null;
  resume_file_key: string | null;
  resume_filename: string | null;
  resume_mime: string | null;
  resume_size_bytes: number | null;
  cover_letter: string | null;
  status: JobApplicationStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type JobPosting = {
  id: string;
  title: string;
  department: string;
  location: string;
  type: JobType;
  description: string;
  requirements: string[];
  salary_range: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

function getPrivilegedClient() {
  try {
    return createAdminClient();
  } catch {
    return createClient();
  }
}

const fetchActiveJobsCached = cache(
  unstable_cache(
    async (): Promise<JobPosting[]> => {
      try {
        const supabase = getOptionalPublicClient();
        if (!supabase) return [];

        const { data, error } = await supabase
          .from('job_postings')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('[careers] getActiveJobs error:', error.message);
          return [];
        }

        return (data ?? []) as JobPosting[];
      } catch (err) {
        console.error('[careers] unexpected getActiveJobs error:', err);
        return [];
      }
    },
    ['active-jobs-v2'],
    { tags: ['careers'], revalidate: 3600 }
  )
);

/**
 * Fetch only active job postings (for public /careers page).
 */
export async function getActiveJobs(): Promise<JobPosting[]> {
  return fetchActiveJobsCached();
}

/**
 * Resolve a single active job posting by exact UUID or slugified title.
 */
export async function getActiveJobByIdOrSlug(idOrSlug: string): Promise<JobPosting | null> {
  const clean = decodeURIComponent(idOrSlug).trim().toLowerCase();
  if (!clean) return null;
  const activeJobs = await getActiveJobs();
  return (
    activeJobs.find((job) => job.id.toLowerCase() === clean) ||
    activeJobs.find((job) => slugifyJobTitle(job.title) === clean) ||
    null
  );
}

/**
 * Fetch all job postings (for Admin /admin/pages/careers).
 */
export async function getAllJobs(): Promise<JobPosting[]> {
  try {
    const { supabase: client } = await getAuthenticatedAdminClient();
    if (!client) return [];
    const { data, error } = await (client as any)
      .from('job_postings')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[careers] getAllJobs error:', error.message);
      return [];
    }

    return (data ?? []) as JobPosting[];
  } catch (err) {
    console.error('[careers] unexpected getAllJobs error:', err);
    return [];
  }
}

/**
 * Create or update a job posting.
 */
export async function upsertJob(job: {
  id?: string;
  title: string;
  department: string;
  location?: string;
  type: JobType;
  description: string;
  requirements?: string[];
  salary_range?: string;
  is_active: boolean;
}): Promise<{ success: boolean; error?: string }> {
  try {
    if (!job.title.trim() || !job.department.trim() || !job.description.trim()) {
      return { success: false, error: 'Title, department, and description are required.' };
    }

    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const payload: Record<string, unknown> = {
      title: job.title.trim(),
      department: job.department.trim(),
      location: job.location?.trim() || 'Nalasopara West, Palghar',
      type: job.type || 'Full-time',
      description: job.description.trim(),
      requirements: Array.isArray(job.requirements) ? job.requirements : [],
      salary_range: job.salary_range?.trim() || null,
      is_active: Boolean(job.is_active),
      updated_at: new Date().toISOString(),
    };

    if (job.id && !job.id.startsWith('temp_')) {
      payload.id = job.id;
    }

    const { error } = await (client as any)
      .from('job_postings')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      console.error('[careers] upsertJob error:', error.message);
      return { success: false, error: error.message };
    }

    revalidateTag('careers');
    revalidatePath('/careers');
    revalidatePath('/admin/pages/careers');
    return { success: true };
  } catch (err: any) {
    console.error('[careers] unexpected upsertJob error:', err);
    return { success: false, error: err.message || 'Failed to save job posting.' };
  }
}

/**
 * Delete a job posting by ID.
 */
export async function deleteJob(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const { error } = await (client as any)
      .from('job_postings')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[careers] deleteJob error:', error.message);
      return { success: false, error: error.message };
    }

    revalidateTag('careers');
    revalidatePath('/careers');
    revalidatePath('/admin/pages/careers');
    return { success: true };
  } catch (err: any) {
    console.error('[careers] unexpected deleteJob error:', err);
    return { success: false, error: err.message || 'Failed to delete job posting.' };
  }
}

/**
 * Optional one-click starter import for empty careers table.
 */
export async function importStarterJobs(): Promise<{ success: boolean; count?: number; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const validTypes: JobType[] = ['Full-time', 'Part-time', 'Contract', 'Internship'];

    const { data: existingRows } = await (client as any)
      .from('job_postings')
      .select('title');
    const existingTitles = new Set(
      ((existingRows ?? []) as Array<{ title?: string }>).map((r) => (r.title || '').trim().toLowerCase())
    );

    const rows = MOCK_JOBS.filter(
      (j) => !existingTitles.has(j.title.trim().toLowerCase())
    ).map((j) => ({
      title: j.title,
      department: j.department,
      location: j.location,
      type: validTypes.includes(j.type as JobType) ? j.type : 'Full-time',
      description: j.description,
      requirements:
        j.requirements && j.requirements.length > 0
          ? j.requirements
          : j.experience
            ? [`Experience: ${j.experience}`]
            : [],
      salary_range: j.salary || null,
      is_active: j.status.toLowerCase() === 'open',
      updated_at: new Date().toISOString(),
    }));

    if (rows.length === 0) {
      return { success: true, count: 0 };
    }

    const { error } = await (client as any).from('job_postings').insert(rows);
    if (error) {
      return { success: false, error: error.message };
    }

    revalidateTag('careers');
    revalidatePath('/careers');
    revalidatePath('/admin/pages/careers');
    return { success: true, count: rows.length };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to import starter jobs.' };
  }
}

/**
 * Admin: list submitted job applications (returns empty array gracefully if table pending migration).
 */
export async function getAdminJobApplications(): Promise<{
  applications: JobApplicationRecord[];
  tableMissing?: boolean;
}> {
  try {
    const { supabase: client } = await getAuthenticatedAdminClient();
    if (!client) return { applications: [] };

    const { data, error } = await (client as any)
      .from('job_applications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300);

    if (error) {
      if (error.code === '42P01' || /job_applications/i.test(error.message || '')) {
        return { applications: [], tableMissing: true };
      }
      console.error('[careers] getAdminJobApplications error:', error.message);
      return { applications: [] };
    }

    return { applications: (data ?? []) as JobApplicationRecord[] };
  } catch (err) {
    console.error('[careers] unexpected getAdminJobApplications error:', err);
    return { applications: [] };
  }
}

export async function updateJobApplicationStatus(
  id: string,
  status: JobApplicationStatus,
  adminNotes?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };

    const updates: Record<string, unknown> = {
      status,
      updated_at: new Date().toISOString(),
    };
    if (adminNotes !== undefined) {
      updates.admin_notes = adminNotes.trim() || null;
    }

    const { error } = await (client as any)
      .from('job_applications')
      .update(updates)
      .eq('id', id);

    if (error) return { success: false, error: error.message };
    revalidatePath('/admin/pages/careers');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to update application status.' };
  }
}

export async function deleteJobApplication(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };

    const { error } = await (client as any)
      .from('job_applications')
      .delete()
      .eq('id', id);

    if (error) return { success: false, error: error.message };
    revalidatePath('/admin/pages/careers');
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to delete application.' };
  }
}

