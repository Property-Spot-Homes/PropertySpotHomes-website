import React from 'react';
import type { Metadata } from 'next';
import { getActiveJobs } from '@/lib/api/careers';
import { getGlobalSettings } from '@/lib/api/global-settings';
import { CareersClient } from '@/components/careers/CareersClient';
import { buildShareMetadata } from '@/lib/seo/metadata';

export const revalidate = 3600;

export const metadata: Metadata = buildShareMetadata({
  title: 'Careers at Property Spot Homes Private Limited',
  description:
    'Join Property Spot Homes in Nalasopara West, Palghar. Explore open real estate sales and marketing roles and apply directly with your resume.',
  path: '/careers',
});

export default async function CareersPage() {
  const [jobs, globalSettings] = await Promise.all([
    getActiveJobs(),
    getGlobalSettings(),
  ]);

  return (
    <CareersClient
      jobs={jobs}
      contactEmail={globalSettings.contact_email || 'official@propertyspothomes.com'}
      contactPhone={globalSettings.contact_phone || '+91 72197 65947'}
      officeAddress={
        globalSettings.office_address ||
        "Property Spot Homes Private Limited, Shop 12/13, 2nd Floor, The Midtown, Virar Nalasopara Link Road, Near St. Anne's High School, Sri Prastha Complex, Nalasopara West, Palghar - 401203"
      }
    />
  );
}
