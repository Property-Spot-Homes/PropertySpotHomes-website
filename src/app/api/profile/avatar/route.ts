import { NextRequest, NextResponse } from 'next/server';
import { PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { createClient } from '@/utils/supabase/server';
import { r2Client, R2_BUCKET, R2_PUBLIC_URL } from '@/lib/storage/r2';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: 'Image file is required.' }, { status: 400 });
    }

    const ext = ALLOWED_MIME_TO_EXT[file.type.toLowerCase()];
    if (!ext) {
      return NextResponse.json(
        { success: false, error: 'Only JPG, PNG, and WebP images are supported.' },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { success: false, error: 'Profile image must be under 5 MB.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const key = `avatars/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    await r2Client.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: file.type,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    const base = R2_PUBLIC_URL.endsWith('/') ? R2_PUBLIC_URL.slice(0, -1) : R2_PUBLIC_URL;
    const publicUrl = base ? `${base}/${key}` : `/${key}`;

    return NextResponse.json({
      success: true,
      publicUrl,
      fileKey: key,
    });
  } catch (err: any) {
    console.error('[profile/avatar POST] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to upload profile image.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const rawUrl = typeof body?.avatarUrl === 'string' ? body.avatarUrl.trim() : '';
    const base = R2_PUBLIC_URL.endsWith('/') ? R2_PUBLIC_URL : `${R2_PUBLIC_URL}/`;

    if (rawUrl && R2_PUBLIC_URL && rawUrl.startsWith(base)) {
      const key = rawUrl.slice(base.length);
      // Only allow deleting objects scoped to the caller's own avatar folder
      if (key.startsWith(`avatars/${user.id}/`)) {
        await r2Client
          .send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }))
          .catch(() => {});
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[profile/avatar DELETE] Error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to remove profile image.' },
      { status: 500 }
    );
  }
}
