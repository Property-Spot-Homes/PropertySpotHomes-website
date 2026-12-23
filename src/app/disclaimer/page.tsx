import React from 'react';
import type { Metadata } from 'next';
import { getLegalPageData } from '@/lib/api/cms-pages';
import { LegalPageView } from '@/components/legal/LegalPageView';

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getLegalPageData('disclaimer');
  return {
    title: page.metaTitle || page.title,
    description: page.metaDescription,
  };
}

export default async function DisclaimerPage() {
  const page = await getLegalPageData('disclaimer');
  return <LegalPageView page={page} />;
}
