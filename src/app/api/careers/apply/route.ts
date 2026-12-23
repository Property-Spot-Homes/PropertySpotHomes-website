import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { createAdminClient } from '@/utils/supabase/admin';
import { checkSharedRateLimit } from '@/lib/utils/rate-limit';
import { getR2Client, getR2Bucket, getR2PublicUrl } from '@/lib/storage/r2';
import {
  detectResumeFileType,
  MAX_RESUME_BYTES,
  sanitizeResumeFilename,
} from '@/lib/utils/career-upload';

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('cf-connecting-ip') ||
      'unknown';

    if (!(await checkSharedRateLimit('careers_apply', ip, 5, 60000))) {
      return NextResponse.json(
        {
          success: false,
          error: 'Too many applications submitted from this connection. Please wait a minute and try again.',
        },
        { status: 429 }
      );
    }

    const formData = await req.formData();

    const honeypot = String(formData.get('website_hp') || '').trim();
    if (honeypot) {
      return NextResponse.json({ success: true });
    }

    const jobIdRaw = String(formData.get('job_id') || '').trim();
    const jobTitle = String(formData.get('job_title') || '').trim();
    const department = String(formData.get('department') || '').trim();
    const applicantName = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const phoneRaw = String(formData.get('phone') || '').trim();
    const coverLetter = String(formData.get('cover_letter') || '').trim();
    const resumeLinkRaw = String(formData.get('resume_url') || '').trim();
    const resumeFile = formData.get('resume_file');

    if (applicantName.length < 2 || applicantName.length > 100) {
      return NextResponse.json(
        { success: false, error: 'Please enter your full name (2–100 characters).' },
        { status: 400 }
      );
    }

    if (!EMAIL_RX.test(email)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const digits = phoneRaw.replace(/\D/g, '');
    const tenDigitMobile = digits.length >= 10 ? digits.slice(-10) : digits;
    if (!/^[6-9]\d{9}$/.test(tenDigitMobile)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid 10-digit Indian mobile number.' },
        { status: 400 }
      );
    }

    if (!jobTitle) {
      return NextResponse.json(
        { success: false, error: 'Target job position is missing.' },
        { status: 400 }
      );
    }

    let uploadedKey: string | null = null;
    let uploadedPublicUrl: string | null = null;
    let resumeFilename: string | null = null;
    let resumeMime: string | null = null;
    let resumeSizeBytes: number | null = null;

    if (resumeFile instanceof File && resumeFile.size > 0) {
      if (resumeFile.size > MAX_RESUME_BYTES) {
        return NextResponse.json(
          { success: false, error: 'Resume file must be 5 MB or smaller.' },
          { status: 400 }
        );
      }

      const arrayBuffer = await resumeFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const detected = detectResumeFileType(buffer, resumeFile.type, resumeFile.name);
      if (!detected) {
        return NextResponse.json(
          {
            success: false,
            error: 'Unsupported resume format. Please upload a valid PDF or image (JPG, PNG, WebP).',
          },
          { status: 400 }
        );
      }

      const safeFolder =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(jobIdRaw)
          ? jobIdRaw
          : 'general';
      const key = `resumes/${safeFolder}/${Date.now()}-${crypto.randomUUID()}.${detected.ext}`;

      const r2PublicUrl = getR2PublicUrl();
      await getR2Client().send(
        new PutObjectCommand({
          Bucket: getR2Bucket(),
          Key: key,
          Body: buffer,
          ContentType: detected.mime,
          CacheControl: 'private, max-age=31536000',
        })
      );

      const base = r2PublicUrl.endsWith('/') ? r2PublicUrl.slice(0, -1) : r2PublicUrl;
      uploadedKey = key;
      uploadedPublicUrl = base ? `${base}/${key}` : `/${key}`;
      resumeFilename = sanitizeResumeFilename(resumeFile.name, detected.ext);
      resumeMime = detected.mime;
      resumeSizeBytes = resumeFile.size;
    } else if (resumeLinkRaw) {
      try {
        const parsed = new URL(resumeLinkRaw);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          return NextResponse.json(
            { success: false, error: 'Resume link must start with https:// or http://.' },
            { status: 400 }
          );
        }
        uploadedPublicUrl = parsed.toString();
      } catch {
        return NextResponse.json(
          { success: false, error: 'Please upload your resume (PDF/Image) or provide a valid URL.' },
          { status: 400 }
        );
      }
    } else {
      return NextResponse.json(
        {
          success: false,
          error: 'Please upload your resume (PDF or image) before submitting.',
        },
        { status: 400 }
      );
    }

    const supabaseAdmin = createAdminClient();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(jobIdRaw);

    const { data: insertedApp, error: appErr } = await (supabaseAdmin as any)
      .from('job_applications')
      .insert({
        job_id: isUuid ? jobIdRaw : null,
        job_title: jobTitle,
        department: department || null,
        applicant_name: applicantName,
        email,
        phone: tenDigitMobile,
        resume_url: uploadedPublicUrl,
        resume_file_key: uploadedKey,
        resume_filename: resumeFilename,
        resume_mime: resumeMime,
        resume_size_bytes: resumeSizeBytes,
        cover_letter: coverLetter || null,
        status: 'new',
      })
      .select('id')
      .single();

    if (appErr) {
      // Graceful fallback into enquiries if job_applications migration hasn't run yet
      if (appErr.code === '42P01' || /job_applications/i.test(appErr.message || '')) {
        console.warn('[careers/apply] job_applications table missing; storing in enquiries fallback.');
        const fallbackMessage = [
          `[CAREER APPLICATION: ${jobTitle}${department ? ` (${department})` : ''}]`,
          `Resume: ${uploadedPublicUrl || resumeFilename || 'Uploaded to R2'}`,
          uploadedKey ? `R2 Key: ${uploadedKey}` : '',
          coverLetter ? `Cover Note: ${coverLetter}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        const { error: enqErr } = await (supabaseAdmin as any).from('enquiries').insert({
          name: applicantName,
          mobile: tenDigitMobile,
          email,
          message: fallbackMessage,
          property_id: null,
          status: 'new',
        });

        if (enqErr) {
          return NextResponse.json(
            { success: false, error: 'Failed to submit application.' },
            { status: 500 }
          );
        }

        return NextResponse.json({
          success: true,
          fallbackEnquiry: true,
        });
      }

      console.error('[careers/apply] insert error:', appErr.message);
      return NextResponse.json(
        { success: false, error: 'Failed to save your application. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      applicationId: insertedApp?.id,
    });
  } catch (err: any) {
    console.error('[careers/apply] unexpected error:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Unexpected error while submitting application.' },
      { status: 500 }
    );
  }
}
