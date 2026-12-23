'use server';

import { createClient } from '@/utils/supabase/server';
import { SavedSearch } from '@/lib/types';
import { revalidatePath } from 'next/cache';

/**
 * Retrieves all saved search presets for a logged-in user in /profile.
 */
export async function getSavedSearches(userId?: string): Promise<SavedSearch[]> {
  try {
    const supabase = createClient();

    let targetUserId = userId;
    if (!targetUserId) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) targetUserId = user.id;
      } catch {
        // No session
      }
    }

    if (!targetUserId) {
      return [];
    }

    const { data, error } = await supabase
      .from('saved_searches')
      .select('*')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching saved searches:', error);
      return [];
    }

    return (data || []).map((row) => ({
      id: row.id,
      user_id: row.user_id,
      filters: (typeof row.filters === 'object' && row.filters !== null)
        ? (row.filters as Record<string, unknown>)
        : {},
      created_at: row.created_at,
    }));
  } catch (err) {
    console.error('Unexpected error in getSavedSearches:', err);
    return [];
  }
}

/**
 * Saves current search filter presets for a user.
 */
export async function createSavedSearch(
  filters: Record<string, unknown>,
  userId?: string
): Promise<{ success: boolean; data?: SavedSearch; error?: string }> {
  try {
    const supabase = createClient();

    let targetUserId = userId;
    if (!targetUserId) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) targetUserId = user.id;
      } catch {
        // No session
      }
    }

    if (!targetUserId) {
      return {
        success: false,
        error: 'Please sign in to save your search preferences.',
      };
    }

    const { data, error } = await supabase
      .from('saved_searches')
      .insert({
        user_id: targetUserId,
        filters: filters as any,
      })
      .select('*')
      .single();

    if (error) {
      console.error('Error creating saved search:', error);
      return { success: false, error: error.message };
    }

    revalidatePath('/profile');

    return {
      success: true,
      data: {
        id: data.id,
        user_id: data.user_id,
        filters: data.filters as Record<string, unknown>,
        created_at: data.created_at,
      },
    };
  } catch (err: any) {
    console.error('Unexpected error in createSavedSearch:', err);
    return { success: false, error: err.message || 'Failed to save search' };
  }
}

/**
 * Updates search filter preferences (such as toggling email alerts on a search).
 */
export async function updateSavedSearchFilters(
  id: string,
  filters: Record<string, unknown>,
  userId?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient();

    let targetUserId = userId;
    if (!targetUserId) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) targetUserId = user.id;
      } catch {
        // No session
      }
    }

    let query = supabase
      .from('saved_searches')
      .update({ filters: filters as any })
      .eq('id', id);

    if (targetUserId) {
      query = query.eq('user_id', targetUserId);
    }

    const { error } = await query;

    if (error) {
      console.error('Error updating saved search:', error);
      return { success: false, error: error.message };
    }

    revalidatePath('/profile');
    return { success: true };
  } catch (err: any) {
    console.error('Unexpected error in updateSavedSearchFilters:', err);
    return { success: false, error: err.message || 'Failed to update saved search' };
  }
}

/**
 * Removes a saved search preset from the database.
 */
export async function deleteSavedSearch(
  id: string,
  userId?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient();

    let targetUserId = userId;
    if (!targetUserId) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) targetUserId = user.id;
      } catch {
        // No session
      }
    }

    let query = supabase
      .from('saved_searches')
      .delete()
      .eq('id', id);

    if (targetUserId) {
      query = query.eq('user_id', targetUserId);
    }

    const { error } = await query;

    if (error) {
      console.error('Error deleting saved search:', error);
      return { success: false, error: error.message };
    }

    revalidatePath('/profile');
    return { success: true };
  } catch (err: any) {
    console.error('Unexpected error in deleteSavedSearch:', err);
    return { success: false, error: err.message || 'Failed to delete saved search' };
  }
}
