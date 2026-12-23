import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { safeDeleteR2ByKeyOrUrl } from '@/lib/api/media-assets';
import { pgUuidSchema } from '@/lib/validations/uuid';

const requestSchema = z
  .object({
    fileKey: z.string().trim().min(1).optional(),
    assetId: pgUuidSchema('Invalid asset ID').optional(),
  })
  .refine((data) => Boolean(data.fileKey || data.assetId), {
    message: 'fileKey or assetId is required',
  });

export async function DELETE(req: NextRequest) {
  try {
    // 1. Verify user session
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Verify admin membership
    const adminSupabase = createAdminClient();
    const { data: adminRow } = await adminSupabase
      .from('admin_users')
      .select('id')
      .eq('id', user.id)
      .single();
    if (!adminRow) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    // 3. Parse and validate
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'fileKey or assetId is required' },
        { status: 400 }
      );
    }

    // 4. Reference-counted deletion: only deletes from R2 when refCount === 0
    const result = await safeDeleteR2ByKeyOrUrl({
      fileKey: parsed.data.fileKey,
      assetId: parsed.data.assetId,
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || 'Could not delete asset' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      deletedFromR2: result.deletedFromR2,
      retainedDueToReferences: result.retainedDueToReferences,
      refCount: result.refCount,
    });
  } catch (err: any) {
    console.error('[upload/delete] Error:', err);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
