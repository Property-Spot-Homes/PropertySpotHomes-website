'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { cache } from 'react';
import { getOptionalPublicClient } from '@/utils/supabase/public';
import { slugify } from '@/lib/utils/media-naming';
import { BLOG_POSTS } from '@/lib/data/blog';

export type BlogPostRecord = {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  cover_image: string | null;
  cover_image_alt?: string | null;
  category: string;
  read_time: number;
  author: string;
  seo_title?: string | null;
  meta_description: string | null;
  focus_keyword?: string | null;
  secondary_keywords?: string[];
  tags: string[];
  published: boolean;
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

const fetchPublishedPostsCached = cache(
  unstable_cache(
    async (limit?: number): Promise<BlogPostRecord[]> => {
      try {
        const supabase = getOptionalPublicClient();
        if (!supabase) return [];

        let query = supabase
          .from('blog_posts')
          .select('*')
          .eq('published', true)
          .order('created_at', { ascending: false });

        if (limit) {
          query = query.limit(limit);
        }

        const { data, error } = await query;
        if (error) {
          console.error('[blog] getPublishedPosts error:', error.message);
          return [];
        }

        return (data ?? []) as BlogPostRecord[];
      } catch (err) {
        console.error('[blog] unexpected getPublishedPosts error:', err);
        return [];
      }
    },
    ['blog-published-posts-v1'],
    { tags: ['blog'], revalidate: 3600 }
  )
);

/**
 * Fetch published blog posts (for public /blog and homepage BlogTeaser).
 */
export async function getPublishedPosts(limit?: number): Promise<BlogPostRecord[]> {
  return fetchPublishedPostsCached(limit);
}

/**
 * Fetch all blog posts including drafts (for Admin /admin/blog).
 */
export async function getAllPosts(): Promise<BlogPostRecord[]> {
  try {
    const { supabase: client } = await getAuthenticatedAdminClient();
    if (!client) return [];
    const { data, error } = await (client as any)
      .from('blog_posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[blog] getAllPosts error:', error.message);
      return [];
    }

    return (data ?? []) as BlogPostRecord[];
  } catch (err) {
    console.error('[blog] unexpected getAllPosts error:', err);
    return [];
  }
}

const fetchPostBySlugCached = cache(
  unstable_cache(
    async (slug: string): Promise<BlogPostRecord | null> => {
      try {
        const supabase = getOptionalPublicClient();
        if (!supabase) return null;

        const { data, error } = await supabase
          .from('blog_posts')
          .select('*')
          .eq('slug', slug)
          .eq('published', true)
          .single();

        if (error || !data) {
          return null;
        }

        return data as BlogPostRecord;
      } catch {
        return null;
      }
    },
    ['blog-post-by-slug-v1'],
    { tags: ['blog'], revalidate: 3600 }
  )
);

/**
 * Fetch a single published post by slug (for /blog/[slug]).
 */
export async function getPostBySlug(slug: string): Promise<BlogPostRecord | null> {
  return fetchPostBySlugCached(slug);
}

/**
 * Resolve a historical blog slug to its current published slug (RSC 301/308 backup).
 */
export async function resolveBlogSlugRedirect(oldSlug: string): Promise<string | null> {
  try {
    const cleanOld = oldSlug.trim().replace(/^\/+|\/+$/g, '');
    if (!cleanOld) return null;

    const supabase = getOptionalPublicClient();
    if (!supabase) return null;

    const { data, error } = await (supabase as any)
      .from('blog_slug_redirects')
      .select('new_slug, blog_posts!inner(published)')
      .eq('old_slug', cleanOld)
      .eq('blog_posts.published', true)
      .limit(1)
      .maybeSingle();

    if (error || !data?.new_slug || data.new_slug === cleanOld) {
      return null;
    }

    return String(data.new_slug);
  } catch {
    return null;
  }
}

async function syncBlogSlugRedirect(
  client: any,
  previousSlug: string | null,
  newSlug: string,
  postId?: string | null
) {
  try {
    // Prevent redirect loops if a previously retired slug becomes active again
    await client.from('blog_slug_redirects').delete().eq('old_slug', newSlug);

    if (!previousSlug || previousSlug === newSlug) return;

    const now = new Date().toISOString();
    // Collapse chains (A -> B then B -> C becomes A -> C directly)
    await client
      .from('blog_slug_redirects')
      .update({ new_slug: newSlug, updated_at: now })
      .eq('new_slug', previousSlug);

    await client.from('blog_slug_redirects').upsert(
      {
        old_slug: previousSlug,
        new_slug: newSlug,
        post_id: postId || null,
        updated_at: now,
      },
      { onConflict: 'old_slug' }
    );
  } catch {
    // Gracefully skip if blog_slug_redirects migration has not been applied yet
  }
}

/**
 * Create or update a blog post.
 */
export async function upsertPost(post: {
  id?: string;
  title: string;
  slug?: string;
  content: string;
  excerpt?: string;
  cover_image?: string;
  cover_image_alt?: string;
  category?: string;
  read_time?: number;
  author?: string;
  seo_title?: string;
  meta_description?: string;
  focus_keyword?: string;
  secondary_keywords?: string[];
  tags?: string[];
  published: boolean;
}): Promise<{ success: boolean; error?: string }> {
  try {
    if (!post.title.trim() || !post.content.trim()) {
      return { success: false, error: 'Title and content are required.' };
    }

    const cleanSlug = (post.slug?.trim() ? slugify(post.slug) : slugify(post.title)) || `post-${Date.now()}`;
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };

    const isExisting = Boolean(post.id && !post.id.startsWith('temp_'));
    let previousSlug: string | null = null;
    if (isExisting) {
      const { data: existingRow } = await (client as any)
        .from('blog_posts')
        .select('slug')
        .eq('id', post.id)
        .maybeSingle();
      previousSlug = existingRow?.slug || null;
    }

    const cleanSecondaryKeywords = Array.isArray(post.secondary_keywords)
      ? post.secondary_keywords.map((k) => k.trim()).filter(Boolean)
      : [];

    const payload: Record<string, unknown> = {
      title: post.title.trim(),
      slug: cleanSlug,
      content: post.content.trim(),
      excerpt: post.excerpt?.trim() || null,
      cover_image: post.cover_image?.trim() || null,
      cover_image_alt: post.cover_image_alt?.trim() || null,
      category: post.category?.trim() || 'Real Estate Guide',
      read_time: Number(post.read_time) || 5,
      author: post.author?.trim() || 'Property Spot Team',
      seo_title: post.seo_title?.trim() || null,
      meta_description: post.meta_description?.trim() || null,
      focus_keyword: post.focus_keyword?.trim() || null,
      secondary_keywords: cleanSecondaryKeywords,
      tags: Array.isArray(post.tags) ? post.tags : [],
      published: Boolean(post.published),
      updated_at: new Date().toISOString(),
    };

    if (isExisting) {
      payload.id = post.id;
    }

    let { data: savedRow, error } = await (client as any)
      .from('blog_posts')
      .upsert(payload, { onConflict: 'id' })
      .select('id')
      .maybeSingle();

    // Compatibility guard: if SEO migration columns haven't been run in SQL Editor yet,
    // retry cleanly with core columns instead of blocking saves.
    if (
      error &&
      /(seo_title|focus_keyword|secondary_keywords|cover_image_alt)/i.test(error.message || '')
    ) {
      const legacyPayload = { ...payload };
      delete legacyPayload.seo_title;
      delete legacyPayload.focus_keyword;
      delete legacyPayload.secondary_keywords;
      delete legacyPayload.cover_image_alt;

      const retryRes = await (client as any)
        .from('blog_posts')
        .upsert(legacyPayload, { onConflict: 'id' })
        .select('id')
        .maybeSingle();
      savedRow = retryRes.data;
      error = retryRes.error;
    }

    if (error) {
      console.error('[blog] upsertPost error:', error.message);
      return { success: false, error: error.message };
    }

    await syncBlogSlugRedirect(client as any, previousSlug, cleanSlug, savedRow?.id || post.id);

    revalidateTag('blog');
    revalidatePath('/blog');
    revalidatePath(`/blog/${cleanSlug}`);
    if (previousSlug && previousSlug !== cleanSlug) {
      revalidatePath(`/blog/${previousSlug}`);
    }
    revalidatePath('/sitemap.xml');
    revalidatePath('/admin/blog');
    revalidatePath('/');

    return { success: true };
  } catch (err: any) {
    console.error('[blog] unexpected upsertPost error:', err);
    return { success: false, error: err.message || 'Failed to save blog post.' };
  }
}

/**
 * Delete a blog post by ID.
 */
export async function deletePost(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };

    const { data: existingRow } = await (client as any)
      .from('blog_posts')
      .select('slug')
      .eq('id', id)
      .maybeSingle();

    const { error } = await (client as any)
      .from('blog_posts')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[blog] deletePost error:', error.message);
      return { success: false, error: error.message };
    }

    revalidateTag('blog');
    revalidatePath('/blog');
    if (existingRow?.slug) {
      revalidatePath(`/blog/${existingRow.slug}`);
    }
    revalidatePath('/sitemap.xml');
    revalidatePath('/admin/blog');
    revalidatePath('/');
    return { success: true };
  } catch (err: any) {
    console.error('[blog] unexpected deletePost error:', err);
    return { success: false, error: err.message || 'Failed to delete blog post.' };
  }
}

/**
 * Optional one-click import of the 8 starter articles from static data into Supabase.
 */
export async function importStarterBlogPosts(): Promise<{ success: boolean; count?: number; error?: string }> {
  try {
    const { supabase: client, error: authErr } = await getAuthenticatedAdminClient();
    if (!client) return { success: false, error: authErr || 'Unauthorized' };
    const rows = BLOG_POSTS.map((p) => ({
      title: p.title,
      slug: p.slug,
      content: p.content,
      excerpt: p.excerpt,
      cover_image: p.cover_image,
      category: p.category,
      read_time: parseInt(p.read_time, 10) || 5,
      author: 'Property Spot Editorial',
      meta_description: p.meta_description || p.excerpt,
      tags: p.tags && p.tags.length > 0 ? p.tags : [p.category],
      published: true,
      updated_at: new Date().toISOString(),
    }));

    const { error } = await (client as any)
      .from('blog_posts')
      .upsert(rows, { onConflict: 'slug' });

    if (error) {
      console.error('[blog] importStarterBlogPosts error:', error.message);
      return { success: false, error: error.message };
    }

    revalidateTag('blog');
    revalidatePath('/blog');
    revalidatePath('/sitemap.xml');
    revalidatePath('/admin/blog');
    revalidatePath('/');
    return { success: true, count: rows.length };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to import starter posts.' };
  }
}

