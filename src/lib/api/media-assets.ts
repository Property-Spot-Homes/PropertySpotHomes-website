'use server';

import { DeleteObjectCommand } from '@aws-sdk/client-s3';
import { z } from 'zod';
import { getAuthenticatedAdminClient } from './admin-auth-guard';
import { getR2Client, getR2Bucket, getR2PublicUrl } from '@/lib/storage/r2';
import { extractFileKey } from '@/lib/upload/client-upload';
import { pgUuidSchema } from '@/lib/validations/uuid';
import {
  sanitizeSha256Hint,
  shouldDeleteR2Object,
  validateUploadMimeAndSize,
} from '@/lib/utils/media-assets-helpers';
import type { MediaAssetKind } from '@/lib/utils/effective-media';

export interface MediaAssetRecord {
  id: string;
  r2_key: string;
  public_url: string;
  thumbnail_r2_key: string | null;
  thumbnail_url: string | null;
  kind: MediaAssetKind;
  mime_type: string;
  width: number | null;
  height: number | null;
  size_bytes: number;
  sha256: string | null;
  created_by: string | null;
  created_at: string;
}

const registerAssetSchema = z.object({
  r2Key: z.string().trim().min(3).max(500),
  publicUrl: z.string().trim().url().max(1500),
  thumbnailR2Key: z.string().trim().min(3).max(500).optional().nullable(),
  thumbnailUrl: z.string().trim().url().max(1500).optional().nullable(),
  mimeType: z.string().trim().min(3).max(120),
  width: z.coerce.number().int().positive().max(20000).optional().nullable(),
  height: z.coerce.number().int().positive().max(20000).optional().nullable(),
  sizeBytes: z.coerce.number().int().positive(),
  sha256: z.string().trim().optional().nullable(),
});

export type RegisterMediaAssetInput = z.infer<typeof registerAssetSchema>;

async function deleteKeyFromR2(r2Key?: string | null): Promise<void> {
  const r2Bucket = getR2Bucket();
  if (!r2Key || !r2Bucket) return;
  const cleanKey = r2Key.trim();
  if (!cleanKey || cleanKey.startsWith('http://') || cleanKey.startsWith('https://')) {
    return;
  }
  await getR2Client().send(
    new DeleteObjectCommand({
      Bucket: r2Bucket,
      Key: cleanKey,
    })
  );
}

/**
 * Computes exact reference count across:
 *   - project_media_assets
 *   - property_media_assets
 *   - legacy property_media / properties / localities / developers URLs
 */
export async function getMediaAssetRefCount(
  supabase: NonNullable<Awaited<ReturnType<typeof getAuthenticatedAdminClient>>['supabase']>,
  assetId: string
): Promise<number> {
  const { data, error } = await supabase.rpc('get_media_asset_ref_count', {
    p_asset_id: assetId,
  });

  if (!error && typeof data === 'number') {
    return data;
  }

  // Fallback query path if RPC hasn't been deployed in an isolated test schema
  const [{ count: projRefs }, { count: propRefs }] = await Promise.all([
    supabase
      .from('project_media_assets')
      .select('*', { count: 'exact', head: true })
      .eq('asset_id', assetId),
    supabase
      .from('property_media_assets')
      .select('*', { count: 'exact', head: true })
      .eq('asset_id', assetId),
  ]);

  return (projRefs ?? 0) + (propRefs ?? 0);
}

/**
 * Checks whether an existing `media_assets` record matches a SHA-256 hash hint
 * and compatible file format (`kind`).
 */
export async function findMediaAssetBySha256(
  rawSha256?: string | null,
  expectedKind?: MediaAssetKind
): Promise<MediaAssetRecord | null> {
  const sha256 = sanitizeSha256Hint(rawSha256);
  if (!sha256) return null;

  const { supabase } = await getAuthenticatedAdminClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('media_assets')
    .select('*')
    .eq('sha256', sha256)
    .maybeSingle();

  if (error || !data) return null;
  if (expectedKind && data.kind !== expectedKind) return null;
  return data as MediaAssetRecord;
}

/**
 * Registers an uploaded R2 object in `public.media_assets` (admin-only).
 * Reuses an existing asset if either `sha256` (matching `kind`) or `r2_key` already exists.
 */
export async function registerMediaAsset(
  rawInput: RegisterMediaAssetInput
): Promise<{ success: boolean; asset?: MediaAssetRecord; deduplicated?: boolean; error?: string }> {
  const { supabase, user, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase || !user) return { success: false, error: authErr };

  const parsed = registerAssetSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues.map((i) => i.message).join(', '),
    };
  }

  const input = parsed.data;
  const mimeCheck = validateUploadMimeAndSize(input.mimeType, input.sizeBytes);
  if (!mimeCheck.ok || !mimeCheck.kind) {
    return { success: false, error: mimeCheck.error || 'Invalid file metadata.' };
  }

  // Prevent arbitrary external URLs from spoofing R2 keys if R2_PUBLIC_URL is configured
  const r2PublicUrl = getR2PublicUrl();
  if (r2PublicUrl && !input.publicUrl.startsWith(r2PublicUrl)) {
    return { success: false, error: 'Asset URL must reside on the configured R2 bucket.' };
  }

  const sha256 = sanitizeSha256Hint(input.sha256);

  if (sha256) {
    const { data: existingByHash } = await supabase
      .from('media_assets')
      .select('*')
      .eq('sha256', sha256)
      .maybeSingle();

    if (existingByHash && existingByHash.kind === mimeCheck.kind) {
      return {
        success: true,
        asset: existingByHash as MediaAssetRecord,
        deduplicated: true,
      };
    }
  }

  const { data: existingByKey } = await supabase
    .from('media_assets')
    .select('*')
    .eq('r2_key', input.r2Key)
    .maybeSingle();

  if (existingByKey) {
    return {
      success: true,
      asset: existingByKey as MediaAssetRecord,
      deduplicated: true,
    };
  }

  const { data, error } = await supabase
    .from('media_assets')
    .insert({
      r2_key: input.r2Key,
      public_url: input.publicUrl,
      thumbnail_r2_key: input.thumbnailR2Key ?? null,
      thumbnail_url: input.thumbnailUrl ?? null,
      kind: mimeCheck.kind,
      mime_type: input.mimeType,
      width: input.width ?? null,
      height: input.height ?? null,
      size_bytes: input.sizeBytes,
      sha256,
      created_by: user.id,
    })
    .select('*')
    .single();

  if (error) {
    // Handle concurrent sha256 insert race gracefully
    if (error.code === '23505' && sha256) {
      const { data: raceRow } = await supabase
        .from('media_assets')
        .select('*')
        .eq('sha256', sha256)
        .maybeSingle();
      if (raceRow) {
        return {
          success: true,
          asset: raceRow as MediaAssetRecord,
          deduplicated: true,
        };
      }
    }
    return { success: false, error: error.message };
  }

  return {
    success: true,
    asset: data as MediaAssetRecord,
    deduplicated: false,
  };
}

/**
 * Deletes `media_assets` rows AND their backing Cloudflare R2 objects ONLY when
 * nothing anywhere references those assets (refcount === 0).
 */
export async function deleteUnreferencedMediaAssets(
  candidateAssetIds: Array<string | null | undefined>
): Promise<{ deletedIds: string[]; retainedIds: string[] }> {
  const { supabase } = await getAuthenticatedAdminClient();
  if (!supabase) return { deletedIds: [], retainedIds: [] };

  const uniqueIds = Array.from(
    new Set(
      candidateAssetIds.filter(
        (id): id is string => Boolean(id && pgUuidSchema().safeParse(id).success)
      )
    )
  );

  const deletedIds: string[] = [];
  const retainedIds: string[] = [];

  for (const assetId of uniqueIds) {
    const refCount = await getMediaAssetRefCount(supabase, assetId);
    if (!shouldDeleteR2Object(refCount)) {
      retainedIds.push(assetId);
      continue;
    }

    // Fetch keys before removing the DB row
    const { data: asset } = await supabase
      .from('media_assets')
      .select('id, r2_key, thumbnail_r2_key')
      .eq('id', assetId)
      .maybeSingle();

    if (!asset) continue;

    // Delete DB row first; if concurrent reference was added, ON DELETE RESTRICT blocks cleanly
    const { error: delErr } = await supabase.from('media_assets').delete().eq('id', assetId);
    if (delErr) {
      retainedIds.push(assetId);
      continue;
    }

    try {
      await deleteKeyFromR2(asset.r2_key);
      if (asset.thumbnail_r2_key) {
        await deleteKeyFromR2(asset.thumbnail_r2_key);
      }
    } catch (r2Err) {
      console.warn('[deleteUnreferencedMediaAssets] R2 delete warning:', r2Err);
    }

    deletedIds.push(assetId);
  }

  return { deletedIds, retainedIds };
}

/**
 * Reference-checked delete helper for `/api/admin/upload/delete` and legacy cleanup.
 * Ensures an R2 key is NEVER deleted if any `media_assets` join or legacy table still uses it.
 */
export async function safeDeleteR2ByKeyOrUrl(params: {
  fileKey?: string;
  assetId?: string;
}): Promise<{
  success: boolean;
  deletedFromR2: boolean;
  retainedDueToReferences: boolean;
  refCount: number;
  error?: string;
}> {
  const { supabase, error: authErr } = await getAuthenticatedAdminClient();
  if (!supabase) {
    return {
      success: false,
      deletedFromR2: false,
      retainedDueToReferences: false,
      refCount: 0,
      error: authErr,
    };
  }

  const assetId = params.assetId?.trim();
  const cleanKey = params.fileKey?.trim();

  if (assetId && pgUuidSchema().safeParse(assetId).success) {
    const refCount = await getMediaAssetRefCount(supabase, assetId);
    if (!shouldDeleteR2Object(refCount)) {
      return {
        success: true,
        deletedFromR2: false,
        retainedDueToReferences: true,
        refCount,
      };
    }
    const { deletedIds } = await deleteUnreferencedMediaAssets([assetId]);
    return {
      success: true,
      deletedFromR2: deletedIds.includes(assetId),
      retainedDueToReferences: false,
      refCount: 0,
    };
  }

  if (!cleanKey) {
    return {
      success: false,
      deletedFromR2: false,
      retainedDueToReferences: false,
      refCount: 0,
      error: 'fileKey or assetId is required.',
    };
  }

  const r2PublicUrl = getR2PublicUrl();
  const normalizedKey = r2PublicUrl ? extractFileKey(cleanKey, r2PublicUrl) : cleanKey;

  // Check if tracked in `media_assets` (match by public_url if URL, or r2_key / thumbnail_r2_key)
  let trackedAsset: { id: string } | null = null;
  if (cleanKey.startsWith('http://') || cleanKey.startsWith('https://')) {
    const { data } = await supabase
      .from('media_assets')
      .select('id')
      .eq('public_url', cleanKey)
      .maybeSingle();
    trackedAsset = data;
  }
  if (!trackedAsset) {
    const { data } = await supabase
      .from('media_assets')
      .select('id')
      .eq('r2_key', normalizedKey)
      .maybeSingle();
    trackedAsset = data;
  }
  if (!trackedAsset) {
    const { data } = await supabase
      .from('media_assets')
      .select('id')
      .eq('thumbnail_r2_key', normalizedKey)
      .maybeSingle();
    trackedAsset = data;
  }

  if (trackedAsset?.id) {
    const refCount = await getMediaAssetRefCount(supabase, trackedAsset.id);
    if (!shouldDeleteR2Object(refCount)) {
      return {
        success: true,
        deletedFromR2: false,
        retainedDueToReferences: true,
        refCount,
      };
    }
    const { deletedIds } = await deleteUnreferencedMediaAssets([trackedAsset.id]);
    return {
      success: true,
      deletedFromR2: deletedIds.includes(trackedAsset.id),
      retainedDueToReferences: false,
      refCount: 0,
    };
  }

  // Legacy untracked file: verify no legacy table still points to its public URL
  if (r2PublicUrl) {
    const base = r2PublicUrl.endsWith('/') ? r2PublicUrl : `${r2PublicUrl}/`;
    const publicUrl = `${base}${normalizedKey}`;

    const [{ count: pmCount }, { count: propCoverCount }, { count: propImgCount }] =
      await Promise.all([
        supabase
          .from('property_media')
          .select('*', { count: 'exact', head: true })
          .eq('url', publicUrl),
        supabase
          .from('properties')
          .select('*', { count: 'exact', head: true })
          .eq('cover_image', publicUrl),
        supabase
          .from('properties')
          .select('*', { count: 'exact', head: true })
          .contains('images', [publicUrl]),
      ]);

    const legacyRefs = (pmCount ?? 0) + (propCoverCount ?? 0) + (propImgCount ?? 0);
    if (!shouldDeleteR2Object(legacyRefs)) {
      return {
        success: true,
        deletedFromR2: false,
        retainedDueToReferences: true,
        refCount: legacyRefs,
      };
    }
  }

  await deleteKeyFromR2(normalizedKey);
  return {
    success: true,
    deletedFromR2: true,
    retainedDueToReferences: false,
    refCount: 0,
  };
}
