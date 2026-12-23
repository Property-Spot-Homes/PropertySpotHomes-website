import { NextRequest, NextResponse } from 'next/server';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { getR2Client, getR2Bucket } from '@/lib/storage/r2';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabaseAdmin = createAdminClient();
    const { data: adminRecord } = await supabaseAdmin
      .from('admin_users')
      .select('id')
      .or(`id.eq.${user.id},email.eq.${user.email}`)
      .maybeSingle();

    if (!adminRecord) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { data: appRow, error: rowErr } = await (supabaseAdmin as any)
      .from('job_applications')
      .select('resume_file_key, resume_filename, resume_mime, resume_url')
      .eq('id', id)
      .maybeSingle();

    if (rowErr || !appRow) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    if (appRow.resume_file_key) {
      const obj = await getR2Client().send(
        new GetObjectCommand({
          Bucket: getR2Bucket(),
          Key: appRow.resume_file_key,
        })
      );

      if (!obj.Body) {
        return NextResponse.json({ error: 'Resume file body missing' }, { status: 404 });
      }

      const bytes = await obj.Body.transformToByteArray();
      const safeName = (appRow.resume_filename || 'candidate-resume').replace(/"/g, '');
      const contentType = appRow.resume_mime || obj.ContentType || 'application/octet-stream';

      return new NextResponse(Buffer.from(bytes), {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `inline; filename="${safeName}"`,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, max-age=300',
        },
      });
    }

    if (appRow.resume_url && /^https?:\/\//i.test(appRow.resume_url)) {
      return NextResponse.redirect(appRow.resume_url);
    }

    return NextResponse.json({ error: 'No resume attached to this application' }, { status: 404 });
  } catch (err: any) {
    console.error('[admin/careers/applications/resume GET] error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to load candidate resume' },
      { status: 500 }
    );
  }
}
