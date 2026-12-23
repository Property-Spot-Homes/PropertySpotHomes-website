import React from 'react';
import type { Metadata } from 'next';
import { getContactPageData } from '@/lib/api/cms-pages';
import { getGlobalSettings } from '@/lib/api/global-settings';
import { ContactPageClient } from '@/components/contact/ContactPageClient';
import { buildShareMetadata } from '@/lib/seo/metadata';

export const revalidate = 3600;

export const metadata: Metadata = buildShareMetadata({
  title: 'Contact Us | Property Spot Homes Private Limited',
  description:
    'Visit our Nalasopara West office at The Midtown, call +91 72197 65947, or email official@propertyspothomes.com for verified residential and commercial property guidance.',
  path: '/contact',
});

export default async function ContactPage() {
  const [contactData, globalSettings] = await Promise.all([
    getContactPageData(),
    getGlobalSettings(),
  ]);

  const merged = {
    ...contactData,
    officeAddress: globalSettings.office_address?.trim() || contactData.officeAddress,
    contactPhone: globalSettings.contact_phone?.trim() || contactData.contactPhone,
    contactEmail: globalSettings.contact_email?.trim() || contactData.contactEmail,
    businessHours:
      globalSettings.business_hours?.trim() ||
      contactData.businessHours ||
      'Mon–Sun: 10:30 AM – 7:30 PM',
  };

  return <ContactPageClient data={merged} />;
}
