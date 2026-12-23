import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { buildShareMetadata } from '@/lib/seo/metadata';
import { getActiveJobByIdOrSlug } from '@/lib/api/careers';
import { getGlobalSettings } from '@/lib/api/global-settings';
import { CareerJobDetailClient } from '@/components/careers/CareerJobDetailClient';
import {
  OFFICIAL_CONTACT_EMAIL,
  OFFICIAL_OFFICE_ADDRESS,
  OFFICIAL_SUPPORT_PHONE,
} from '@/lib/constants/company';

export const revalidate = 3600;

interface CareerJobPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: CareerJobPageProps): Promise<Metadata> {
  const { id } = await params;
  const job = await getActiveJobByIdOrSlug(id);
  if (!job) {
    return { title: 'Position Not Found | Careers at Property Spot Homes' };
  }

  return buildShareMetadata({
    title: `${job.title} — Careers | Property Spot Homes`,
    description: `Apply for ${job.title} (${job.department}) at Property Spot Homes Private Limited in ${job.location}.`,
    path: `/careers/${id}`,
  });
}

export default async function CareerJobDetailPage({ params }: CareerJobPageProps) {
  const { id } = await params;
  const [job, globalSettings] = await Promise.all([
    getActiveJobByIdOrSlug(id),
    getGlobalSettings(),
  ]);

  if (!job) {
    notFound();
  }

  return (
    <CareerJobDetailClient
      job={job}
      contactEmail={globalSettings.contact_email || OFFICIAL_CONTACT_EMAIL}
      contactPhone={globalSettings.contact_phone || OFFICIAL_SUPPORT_PHONE}
      officeAddress={globalSettings.office_address || OFFICIAL_OFFICE_ADDRESS}
    />
  );
}
