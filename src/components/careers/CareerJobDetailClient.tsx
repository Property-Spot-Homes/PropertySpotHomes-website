'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Briefcase,
  MapPin,
  Clock,
  IndianRupee,
  CheckCircle2,
  Mail,
  Phone,
  UploadCloud,
  FileText,
  X,
  Building2,
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import type { JobPosting } from '@/lib/api/careers';
import { formatResumeSize, MAX_RESUME_BYTES } from '@/lib/utils/career-upload';

interface CareerJobDetailClientProps {
  job: JobPosting;
  contactEmail: string;
  contactPhone: string;
  officeAddress: string;
}

export function CareerJobDetailClient({
  job,
  contactEmail,
  contactPhone,
  officeAddress,
}: CareerJobDetailClientProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [websiteHp, setWebsiteHp] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const validType =
      file.type === 'application/pdf' ||
      file.type === 'image/jpeg' ||
      file.type === 'image/png' ||
      file.type === 'image/webp' ||
      /\.(pdf|jpe?g|png|webp)$/.test(lowerName);

    if (!validType) {
      toast({
        title: 'Unsupported File Format',
        description: 'Please upload your resume as a PDF or image (JPG, PNG, WebP).',
        type: 'error',
      });
      return;
    }

    if (file.size > MAX_RESUME_BYTES) {
      toast({
        title: 'File Too Large',
        description: 'Resume file must be 5 MB or smaller.',
        type: 'error',
      });
      return;
    }

    setResumeFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanDigits = phone.replace(/\D/g, '');
    const tenDigitMobile = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : cleanDigits;
    if (!/^[6-9]\d{9}$/.test(tenDigitMobile)) {
      toast({
        title: 'Invalid Mobile Number',
        description: 'Please enter a valid 10-digit Indian mobile number (starting with 6-9).',
        type: 'error',
      });
      return;
    }

    if (!resumeFile && !resumeUrl.trim()) {
      toast({
        title: 'Resume Required',
        description: 'Please upload your resume (PDF or image) before applying.',
        type: 'error',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('job_id', job.id);
      formData.append('job_title', job.title);
      formData.append('department', job.department);
      formData.append('name', name.trim());
      formData.append('email', email.trim());
      formData.append('phone', tenDigitMobile);
      formData.append('cover_letter', coverLetter.trim());
      formData.append('resume_url', resumeUrl.trim());
      formData.append('website_hp', websiteHp);
      if (resumeFile) {
        formData.append('resume_file', resumeFile);
      }

      const res = await fetch('/api/careers/apply', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        toast({
          title: 'Application Failed',
          description: json.error || 'Could not submit your application. Please try again.',
          type: 'error',
        });
        return;
      }

      setIsSubmitted(true);
      toast({
        title: 'Application Submitted!',
        description: `We have received your application for ${job.title}.`,
        type: 'success',
      });
    } catch (err: any) {
      toast({
        title: 'Submission Error',
        description: err?.message || 'An unexpected error occurred while uploading your resume.',
        type: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface pb-20">
      {/* Header Banner */}
      <section className="bg-ink text-white py-12 sm:py-16 border-b border-gray-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            href="/careers"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-300 hover:text-white mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Open Positions</span>
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#FF8A6B] text-xs font-bold uppercase tracking-wider mb-3">
                <Briefcase className="w-3.5 h-3.5" />
                {job.department}
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-white tracking-tight">
                {job.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-4 text-sm text-gray-300">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#FF8A6B]" />
                  {job.location}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#FF8A6B]" />
                  {job.type}
                </span>
                {job.salary_range && (
                  <span className="flex items-center gap-1.5 text-white font-semibold">
                    <IndianRupee className="w-4 h-4 text-[#FF8A6B]" />
                    {job.salary_range}
                  </span>
                )}
              </div>
            </div>

            <a
              href="#apply-now-form"
              className={`${buttonVariants({ variant: 'primary', size: 'lg' })} shrink-0`}
            >
              Apply for This Role
            </a>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Full Job Details */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl border border-border p-6 sm:p-8 shadow-sm space-y-6">
              <div>
                <h2 className="text-xl font-bold text-ink mb-3">Role Details &amp; Responsibilities</h2>
                <div className="text-sm sm:text-base text-body leading-relaxed whitespace-pre-line">
                  {job.description}
                </div>
              </div>

              {job.requirements && job.requirements.length > 0 && (
                <div className="pt-6 border-t border-border">
                  <h2 className="text-xl font-bold text-ink mb-4">Candidate Requirements</h2>
                  <ul className="space-y-2.5">
                    {job.requirements.map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm sm:text-base text-body">
                        <CheckCircle2 className="w-4 h-4 text-brand-orange shrink-0 mt-1" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Company & Office Card */}
            <div className="bg-white rounded-2xl border border-border p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-ink font-bold text-base">
                <Building2 className="w-5 h-5 text-brand-orange" />
                <span>Property Spot Homes Private Limited</span>
              </div>
              <p className="text-xs sm:text-sm text-body leading-relaxed flex items-start gap-2">
                <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <span>{officeAddress}</span>
              </p>
              <div className="flex flex-wrap gap-4 pt-2 text-sm font-semibold">
                <a
                  href={`https://wa.me/${contactPhone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-ink hover:text-brand-orange"
                >
                  <Phone className="w-4 h-4 text-brand-orange" />
                  <span>WhatsApp / Call: {contactPhone}</span>
                </a>
                <a
                  href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Application for ${job.title}`)}`}
                  className="inline-flex items-center gap-1.5 text-brand-orange hover:underline"
                >
                  <Mail className="w-4 h-4" />
                  <span>{contactEmail}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right: Application Form with PDF/Image Resume Upload */}
          <div id="apply-now-form" className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-border p-6 sm:p-8 shadow-md sticky top-24">
              {isSubmitted ? (
                <div className="text-center py-6 space-y-4">
                  <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h2 className="text-2xl font-bold text-ink">Application Received!</h2>
                  <p className="text-sm text-body leading-relaxed">
                    Thank you, <strong>{name}</strong>. Your resume and application for{' '}
                    <strong>{job.title}</strong> have been shared with our hiring team at{' '}
                    <strong>{contactEmail}</strong>. We will contact you shortly on{' '}
                    <strong>+91 {phone.replace(/\D/g, '').slice(-10)}</strong>.
                  </p>
                  <div className="pt-2 flex flex-wrap justify-center gap-3">
                    <Link href="/careers" className={buttonVariants({ variant: 'primary' })}>
                      Browse Other Roles
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="border-b border-border pb-3">
                    <h2 className="text-xl font-bold text-ink">Apply for {job.title}</h2>
                    <p className="text-xs text-body mt-1">
                      Upload your resume as a PDF or image (JPG, PNG, WebP · max 5 MB).
                    </p>
                  </div>

                  <div className="hidden" aria-hidden="true">
                    <input
                      type="text"
                      name="website_hp"
                      tabIndex={-1}
                      autoComplete="off"
                      value={websiteHp}
                      onChange={(e) => setWebsiteHp(e.target.value)}
                    />
                  </div>

                  <Input
                    label="Full Name *"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                  <Input
                    label="Email Address *"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <Input
                    label="Phone / WhatsApp Number *"
                    type="tel"
                    inputMode="numeric"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />

                  {/* Resume File Upload (PDF or Image) */}
                  <div>
                    <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1.5">
                      Upload Resume (PDF or Image) *
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,application/pdf,image/jpeg,image/png,image/webp"
                      onChange={handleFilePick}
                      className="hidden"
                    />

                    {resumeFile ? (
                      <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-emerald-300 bg-emerald-50/70">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-5 h-5 text-emerald-700 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink truncate">
                              {resumeFile.name}
                            </p>
                            <p className="text-xs text-muted">
                              {formatResumeSize(resumeFile.size)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setResumeFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="p-1.5 rounded-lg text-muted hover:text-error hover:bg-error/10 transition-colors"
                          aria-label="Remove selected resume"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full flex flex-col items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-border hover:border-brand-orange bg-surface/60 hover:bg-brand-orange/5 transition-colors text-center cursor-pointer"
                      >
                        <UploadCloud className="w-6 h-6 text-brand-orange" />
                        <span className="text-sm font-semibold text-ink">
                          Click to upload Resume (PDF, JPG, PNG, WebP)
                        </span>
                        <span className="text-xs text-muted">Maximum file size: 5 MB</span>
                      </button>
                    )}
                  </div>

                  <Input
                    label="Portfolio / Drive Link (Optional)"
                    type="url"
                    placeholder="https://drive.google.com/..."
                    value={resumeUrl}
                    onChange={(e) => setResumeUrl(e.target.value)}
                  />

                  <Textarea
                    label="Cover Note / Experience Summary (Optional)"
                    placeholder="Tell us briefly about your sales/marketing experience..."
                    rows={3}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                  />

                  <Button
                    variant="primary"
                    type="submit"
                    className="w-full py-3.5 text-base"
                    isLoading={isSubmitting}
                  >
                    {isSubmitting ? 'Uploading Resume & Applying...' : 'Submit Application'}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
