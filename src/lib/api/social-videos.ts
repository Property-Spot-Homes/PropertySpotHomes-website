'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getOptionalPublicClient } from '@/utils/supabase/public';
import { SOCIAL_VIDEOS } from '@/lib/data/social-media';

export type SocialPlatform = 'instagram' | 'youtube' | 'facebook' | 'tiktok';

export type SocialVideoRecord = {
  id: string;
  title: string;
  platform: SocialPlatform;
  video_url: string;
  thumbnail_url: string | null;
  likes_count: string | null;
  sort_order: number;
  is_visible: boolean;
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

const fetchSocialVideosCached = cache(
  unstable_cache(
    async (): Promise<SocialVideoRecord[]> => {
      try {
        const supabase = getOptionalPublicClient();
        if (!supabase) return [];

        const { data, error } = await supabase
          .from('social_videos')
          .select('*')
          .eq('is_visible', true)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false });

        if (error) {
          console.error('[social-videos] getSocialVideos error:', error.message);
          return [];
        }

        return (data ?? []) as SocialVideoRecord[];
      } catch (err) {
        console.error('[social-videos] unexpected getSocialVideos error:', err);
        return [];
      }
    },
    ['social-videos-v1'],
    { tags: ['social-videos'], revalidate: 3600 }
  )
);

/**
 * Fetch only visible social videos (for public Homepage SocialMediaFeed).
 */
export async function getSocialVideos(): Promise<SocialVideoRecord[]> {
  return fetchSocialVideosCached();
}

/**
 * Fetch all social videos (for Admin /admin/pages/social-media).
 */
export async function getAllSocialVideos(): Promise<SocialVideoRecord[]> {
  try {
    const { supabase: client } = await getAuthenticatedAdminClient();
    if (!client) return [];
    const { data, error } = await (client as any)
      .from('social_videos')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[social-videos] getAllSocialVideos error:', error.message);
      return [];
    }

    return (data ?? []) as SocialVideoRecord[];
  } catch (err) {
    console.error('[social-videos] unexpected getAllSocialVideos error:', err);
    return [];
  }
}

/**
 * Create or update a social video record.
 */
export async function upsertSocialVideo(video: {
  id?: string;
  title: string;
  platform: SocialPlatform;
  video_url: string;
  thumbnail_url?: string;
  likes_count?: string;
  sort_order: number;
  is_visible: boolean;
}): Promise<{ success: boolean; error?: string }> {
  try {
    if (!video.title.trim() || !video.video_url.trim()) {
      return { success: false, error: 'Video title and URL are required.' };
    }

    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const payload: Record<string, unknown> = {
      title: video.title.trim(),
      platform: video.platform,
      video_url: video.video_url.trim(),
      thumbnail_url: video.thumbnail_url?.trim() || null,
      likes_count: video.likes_count?.trim() || '0',
      sort_order: Number(video.sort_order) || 0,
      is_visible: Boolean(video.is_visible),
      updated_at: new Date().toISOString(),
    };

    if (video.id && !video.id.startsWith('temp_')) {
      payload.id = video.id;
    }

    const { error } = await (client as any)
      .from('social_videos')
      .upsert(payload, { onConflict: 'id' });

    if (error) {
      console.error('[social-videos] upsertSocialVideo error:', error.message);
      return { success: false, error: error.message };
    }

    revalidateTag('social-videos');
    revalidatePath('/');
    revalidatePath('/admin/pages/social-media');
    return { success: true };
  } catch (err: any) {
    console.error('[social-videos] unexpected upsertSocialVideo error:', err);
    return { success: false, error: err.message || 'Failed to save video.' };
  }
}

/**
 * Delete a social video by ID.
 */
export async function deleteSocialVideo(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const { error } = await (client as any)
      .from('social_videos')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[social-videos] deleteSocialVideo error:', error.message);
      return { success: false, error: error.message };
    }

    revalidateTag('social-videos');
    revalidatePath('/');
    revalidatePath('/admin/pages/social-media');
    return { success: true };
  } catch (err: any) {
    console.error('[social-videos] unexpected deleteSocialVideo error:', err);
    return { success: false, error: err.message || 'Failed to delete video.' };
  }
}

/**
 * Optional one-click starter import for empty social_videos table.
 */
export async function importStarterSocialVideos(): Promise<{ success: boolean; count?: number; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const validPlatforms: SocialPlatform[] = ['instagram', 'youtube', 'facebook', 'tiktok'];

    const rows = SOCIAL_VIDEOS.map((v, idx) => ({
      title: v.title,
      platform: validPlatforms.includes(v.platform as SocialPlatform) ? v.platform : 'youtube',
      video_url: v.video_url,
      thumbnail_url: v.thumbnail_url,
      likes_count: '0',
      sort_order: idx + 1,
      is_visible: Boolean(v.is_active),
      updated_at: new Date().toISOString(),
    }));

    const { error } = await (client as any).from('social_videos').insert(rows);
    if (error) {
      return { success: false, error: error.message };
    }

    revalidateTag('social-videos');
    revalidatePath('/');
    revalidatePath('/admin/pages/social-media');
    return { success: true, count: rows.length };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to import starter videos.' };
  }
}

