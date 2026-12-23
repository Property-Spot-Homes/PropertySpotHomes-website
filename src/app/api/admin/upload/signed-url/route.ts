import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getR2Client, getR2Bucket, getR2PublicUrl } from '@/lib/storage/r2';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import {
  deriveThumbnailKey,
  generateMediaKey,
  generateProjectMediaKey,
  generatePropertyMediaKey,
} from '@/lib/utils/media-naming';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  sanitizeSha256Hint,
  validateUploadMimeAndSize,
} from '@/lib/utils/media-assets-helpers';
import { pgUuidSchema } from '@/lib/validations/uuid';

const requestSchema = z.object({
  filename: z.string().min(1).max(260),
  contentType: z.enum(ALLOWED_UPLOAD_MIME_TYPES),
  size: z.number().positive(),
  folder: z
    .enum([
      'properties',
      'projects',
      'localities',
      'developers',
      'brochures',
      'homepage',
      'blog',
      'social-media',
      'about-us',
      'general',
    ])
    .optional()
    .default('properties'),
  propertyId: pgUuidSchema('Invalid property ID').optional(),
  projectId: pgUuidSchema('Invalid project ID').optional(),
  slug: z.string().max(160).optional(),
  entityType: z
    .enum([
      'property',
      'project',
      'locality',
      'developer',
      'homepage',
      'blog',
      'social-media',
      'about-us',
      'general',
    ])
    .optional(),
  mediaCategory: z
    .enum([
      'image',
      'gallery',
      'floor-plan',
      'floor_plan',
      'brochure',
      'video',
      'thumbnail',
      'cover',
      'hero',
      'logo',
      'exterior',
      'interior',
      'amenities',
      'locality',
    ])
    .optional(),
  sequence: z.number().int().min(1).optional().default(1),
  // Client-supplied SHA-256 is treated strictly as a dedup hint; never overrides key generation.
  sha256: z.string().trim().optional(),
  includeThumbnail: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  try {
    // 1. Verify user session (cookie-based client)
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Verify admin membership (service role client)
    const adminSupabase = createAdminClient();
    const { data: adminRow } = await adminSupabase
      .from('admin_users')
      .select('id')
      .eq('id', user.id)
      .single();
    if (!adminRow) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    // 3. Parse and validate request body
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid input' },
        { status: 400 }
      );
    }

    const { contentType, size, folder, propertyId, projectId, includeThumbnail } = parsed.data;

    // 4. Server-side MIME type -> kind + size cap verification
    const validation = validateUploadMimeAndSize(contentType, size);
    if (!validation.ok || !validation.kind || !validation.extension) {
      return NextResponse.json(
        { success: false, error: validation.error || 'Unsupported file' },
        { status: 400 }
      );
    }

    const serverKind = validation.kind;
    const ext = validation.extension;

    // 5. Optional SHA-256 dedup hint check (only reuses asset of matching `kind`)
    const sha256Hint = sanitizeSha256Hint(parsed.data.sha256);
    if (sha256Hint) {
      const { data: existingAsset } = await adminSupabase
        .from('media_assets')
        .select('*')
        .eq('sha256', sha256Hint)
        .maybeSingle();

      if (existingAsset && existingAsset.kind === serverKind) {
        return NextResponse.json({
          success: true,
          deduplicated: true,
          kind: existingAsset.kind,
          asset: existingAsset,
          uploadUrl: null,
          fileKey: existingAsset.r2_key,
          publicUrl: existingAsset.public_url,
          thumbnailUploadUrl: null,
          thumbnailKey: existingAsset.thumbnail_r2_key ?? null,
          thumbnailPublicUrl: existingAsset.thumbnail_url ?? null,
        });
      }
    }

    // 6. Strictly generate server-side R2 key (never accept client keys)
    let fileKey: string;
    if (parsed.data.entityType && parsed.data.slug) {
      if (parsed.data.entityType === 'property') {
        fileKey = generatePropertyMediaKey(
          parsed.data.slug,
          (parsed.data.mediaCategory as any) || 'image',
          parsed.data.sequence,
          ext
        );
      } else if (parsed.data.entityType === 'project') {
        fileKey = generateProjectMediaKey(
          parsed.data.slug,
          (parsed.data.mediaCategory as any) || 'cover',
          parsed.data.sequence,
          ext
        );
      } else {
        fileKey = generateMediaKey(
          parsed.data.entityType,
          parsed.data.slug,
          (parsed.data.mediaCategory as any) || 'cover',
          parsed.data.sequence,
          ext
        );
      }
    } else {
      const uniqueId = `${Date.now()}-${crypto.randomUUID()}`;
      const scope = projectId ?? propertyId ?? parsed.data.slug ?? 'general';
      fileKey = `${folder}/${scope}/${uniqueId}.${ext}`;
    }

    // 7. Generate presigned PUT URL(s) (15-minute expiry)
    const r2Client = getR2Client();
    const r2Bucket = getR2Bucket();
    const r2PublicUrl = getR2PublicUrl();
    const command = new PutObjectCommand({
      Bucket: r2Bucket,
      Key: fileKey,
      ContentType: contentType,
    });
    const uploadUrl = await getSignedUrl(r2Client, command, { expiresIn: 900 });
    const publicUrl = `${r2PublicUrl}/${fileKey}`;

    let thumbnailKey: string | null = null;
    let thumbnailUploadUrl: string | null = null;
    let thumbnailPublicUrl: string | null = null;

    if (includeThumbnail && serverKind === 'image') {
      thumbnailKey = deriveThumbnailKey(fileKey);
      const thumbCommand = new PutObjectCommand({
        Bucket: r2Bucket,
        Key: thumbnailKey,
        ContentType: 'image/webp',
      });
      thumbnailUploadUrl = await getSignedUrl(r2Client, thumbCommand, { expiresIn: 900 });
      thumbnailPublicUrl = `${r2PublicUrl}/${thumbnailKey}`;
    }

    return NextResponse.json({
      success: true,
      deduplicated: false,
      kind: serverKind,
      uploadUrl,
      fileKey,
      publicUrl,
      thumbnailUploadUrl,
      thumbnailKey,
      thumbnailPublicUrl,
    });
  } catch (err: any) {
    console.error('[signed-url] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
