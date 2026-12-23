'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Briefcase, MapPin, Clock, ChevronRight, IndianRupee, Mail, Phone } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import type { JobPosting } from '@/lib/api/careers';
import {
  OFFICIAL_CONTACT_EMAIL,
  OFFICIAL_OFFICE_ADDRESS,
  OFFICIAL_SUPPORT_PHONE,
} from '@/lib/constants/company';

interface CareersClientProps {
  jobs: JobPosting[];
  contactEmail?: string;
  contactPhone?: string;
  officeAddress?: string;
}

export function CareersClient({
  jobs,
  contactEmail = OFFICIAL_CONTACT_EMAIL,
  contactPhone = OFFICIAL_SUPPORT_PHONE,
  officeAddress = OFFICIAL_OFFICE_ADDRESS,
}: CareersClientProps) {
  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Hero Section */}
      <section className="relative bg-ink text-white py-20 sm:py-32 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <Image
            src="/banner.png"
            alt="Property Spot Homes Banner"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/80 to-transparent" />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-block px-3 py-1 bg-white/10 text-[#FF8A6B] font-bold text-xs uppercase tracking-wider rounded-full backdrop-blur-sm border border-[#FF8A6B]/30">
            Join Our Team
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold font-heading text-white tracking-tight mt-4 mb-6">
            Build the Future of Real Estate
          </h1>
          <p className="text-lg text-white/80 max-w-2xl mx-auto">
            At Property Spot Homes, we are transforming how people find their dream homes in Vasai-Virar and Palghar. Join our mission and grow your career in a dynamic, fast-paced environment.
          </p>
        </div>
      </section>

      {/* Openings Section */}
      <section className="py-16 px-4 sm:px-6 max-w-5xl mx-auto w-full flex-1">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold text-ink">Current Openings</h2>
          <p className="text-body mt-2">
            Click any position to view full details and apply online with your resume (PDF or image).
          </p>
        </div>

        {jobs.length === 0 ? (
          <div className="bg-white rounded-xl p-10 text-center border border-border">
            <Briefcase className="w-12 h-12 text-muted mx-auto mb-4" />
            <h3 className="text-xl font-bold text-ink mb-2">No open positions right now</h3>
            <p className="text-body">
              We are not actively hiring at the moment, but feel free to check back later!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => (
              <Link
                key={job.id}
                href={`/careers/${job.id}`}
                className="group bg-white rounded-xl p-6 border border-border hover:border-brand-orange/60 hover:shadow-md transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
              >
                <div>
                  <h3 className="text-xl font-bold text-ink group-hover:text-brand-orange transition-colors mb-2">
                    {job.title}
                  </h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-body">
                    <span className="flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-muted" /> {job.department}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-muted" /> {job.location}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-muted" /> {job.type}
                    </span>
                    {job.salary_range && (
                      <span className="flex items-center gap-1.5 font-medium text-brand-orange">
                        <IndianRupee className="w-4 h-4" /> {job.salary_range}
                      </span>
                    )}
                  </div>
                </div>
                <span className={buttonVariants({ variant: 'primary' })}>
                  View Details &amp; Apply
                  <ChevronRight className="w-4 h-4 ml-1" />
                </span>
              </Link>
            ))}

            <div className="mt-8 bg-white rounded-xl p-6 border border-border flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-ink">
                    Property Spot Homes Private Limited — Apply Directly
                  </h3>
                  <p className="text-sm text-body mt-1">
                    Freshers &amp; experienced candidates can apply. Select any role above to upload your resume online, or share your CV via WhatsApp or email.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm font-semibold shrink-0">
                  <a
                    href={`mailto:${contactEmail}?subject=Career%20Application%20-%20Property%20Spot%20Homes`}
                    className="inline-flex items-center gap-1.5 text-brand-orange hover:underline min-h-[44px]"
                  >
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>{contactEmail}</span>
                  </a>
                  <a
                    href={`https://wa.me/${contactPhone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-ink hover:text-brand-orange min-h-[44px]"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>WhatsApp / Call: {contactPhone}</span>
                  </a>
                </div>
              </div>
              <div className="pt-3 border-t border-border flex items-start gap-2 text-xs text-body">
                <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <span>{officeAddress}</span>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
