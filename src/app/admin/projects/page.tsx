import React from 'react';
import { getAdminProjects } from '@/lib/api/projects-admin';
import { getAdminDevelopers } from '@/lib/api/developers-admin';
import { getLocalities } from '@/lib/api/localities';
import { DevelopersAndProjectsClient } from '@/components/admin/DevelopersAndProjectsClient';

export const dynamic = 'force-dynamic';

interface AdminProjectsPageProps {
  searchParams?: Promise<{ tab?: string }>;
}

export default async function AdminProjectsPage({ searchParams }: AdminProjectsPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const [projects, developers, localities] = await Promise.all([
    getAdminProjects(),
    getAdminDevelopers(),
    getLocalities(),
  ]);

  const initialTab = resolvedSearchParams?.tab === 'developers' ? 'developers' : 'projects';

  return (
    <DevelopersAndProjectsClient
      initialProjects={projects}
      initialDevelopers={developers}
      localities={localities}
      initialTab={initialTab}
    />
  );
}
