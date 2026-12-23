'use server';

import { createClient } from '@/utils/supabase/server';
import { NotificationPreference } from '@/lib/types';
import { revalidatePath } from 'next/cache';

/**
 * Retrieves the email alert notification preferences for a user.
 * Falls back to default preferences (alerts enabled) if not configured yet.
 */
export async function getNotificationPreferences(
  userId?: string
): Promise<NotificationPreference | null> {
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
      return null;
    }

    const { data, error } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', targetUserId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching notification preferences:', error);
      return {
        user_id: targetUserId,
        email_alerts: true,
        updated_at: new Date().toISOString(),
      };
    }

    if (!data) {
      return {
        user_id: targetUserId,
        email_alerts: true,
        updated_at: new Date().toISOString(),
      };
    }

    return {
      user_id: data.user_id,
      email_alerts: Boolean(data.email_alerts),
      updated_at: data.updated_at,
    };
  } catch (err) {
    console.error('Unexpected error in getNotificationPreferences:', err);
    return null;
  }
}

/**
 * Updates or creates notification preferences for a user.
 */
export async function updateNotificationPreferences(
  prefs: { email_alerts: boolean },
  userId?: string
): Promise<{ success: boolean; data?: NotificationPreference; error?: string }> {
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
        error: 'Please sign in to update notification preferences.',
      };
    }

    const { data, error } = await supabase
      .from('notification_preferences')
      .upsert(
        {
          user_id: targetUserId,
          email_alerts: prefs.email_alerts,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single();

    if (error) {
      console.error('Error updating notification preferences:', error);
      return { success: false, error: error.message };
    }

    revalidatePath('/profile');

    return {
      success: true,
      data: {
        user_id: data.user_id,
        email_alerts: Boolean(data.email_alerts),
        updated_at: data.updated_at,
      },
    };
  } catch (err: any) {
    console.error('Unexpected error in updateNotificationPreferences:', err);
    return {
      success: false,
      error: err.message || 'Failed to update preferences',
    };
  }
}
