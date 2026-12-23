'use server';

import { createClient } from '@/utils/supabase/server';
import { Property } from '@/lib/types';
import { mapPropertyRow } from '@/lib/utils/property-mapper';
import { revalidatePath } from 'next/cache';

/**
 * Retrieves all properties bookmarked by a user for the Buyer Dashboard (/profile).
 * Joins saved_properties with full property details and locality data.
 */
export async function getSavedProperties(userId?: string): Promise<Property[]> {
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
      .from('saved_properties')
      .select('*, properties(*, localities(*))')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching saved properties:', error);
      return [];
    }

    const properties: Property[] = [];
    for (const row of data || []) {
      if (row.properties) {
        properties.push(mapPropertyRow(row.properties));
      }
    }

    return properties;
  } catch (err) {
    console.error('Unexpected error in getSavedProperties:', err);
    return [];
  }
}

/**
 * Toggles the saved status of a property (bookmark / unbookmark).
 * If already saved, deletes the bookmark. If not saved, creates it.
 */
export async function toggleSaveProperty(
  propertyId: string,
  userId?: string
): Promise<{ success: boolean; saved: boolean; error?: string }> {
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
        saved: false,
        error: 'Please sign in to save properties to your shortlist.',
      };
    }

    // Check if property is already saved
    const { data: existing, error: checkError } = await supabase
      .from('saved_properties')
      .select('id')
      .eq('user_id', targetUserId)
      .eq('property_id', propertyId)
      .maybeSingle();

    if (checkError) {
      console.error('Error checking saved property:', checkError);
      return { success: false, saved: false, error: checkError.message };
    }

    if (existing) {
      // Remove bookmark
      const { error: deleteError } = await supabase
        .from('saved_properties')
        .delete()
        .eq('id', existing.id);

      if (deleteError) {
        console.error('Error removing saved property:', deleteError);
        return { success: false, saved: true, error: deleteError.message };
      }

      revalidatePath('/profile');
      return { success: true, saved: false };
    } else {
      // Add bookmark
      const { error: insertError } = await supabase
        .from('saved_properties')
        .insert({
          user_id: targetUserId,
          property_id: propertyId,
        });

      if (insertError) {
        console.error('Error saving property:', insertError);
        return { success: false, saved: false, error: insertError.message };
      }

      revalidatePath('/profile');
      return { success: true, saved: true };
    }
  } catch (err: any) {
    console.error('Unexpected error in toggleSaveProperty:', err);
    return {
      success: false,
      saved: false,
      error: err.message || 'Failed to update saved property',
    };
  }
}

/**
 * Returns a fast lookup array of property IDs saved by the user.
 * Used for instant heart icon hydration on PropertyCard components.
 */
export async function getSavedPropertyIds(userId?: string): Promise<string[]> {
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
      .from('saved_properties')
      .select('property_id')
      .eq('user_id', targetUserId);

    if (error) {
      console.error('Error fetching saved property IDs:', error);
      return [];
    }

    return (data || []).map((row) => row.property_id);
  } catch (err) {
    console.error('Unexpected error in getSavedPropertyIds:', err);
    return [];
  }
}
