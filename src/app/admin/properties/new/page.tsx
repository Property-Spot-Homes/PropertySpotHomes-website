import React from 'react';
import { getLocalities } from '@/lib/api/localities';
import { getProjectsForSelect } from '@/lib/api/projects-admin';
import { PropertyForm } from '@/components/admin/PropertyForm';

export const dynamic = 'force-dynamic';

export default async function NewPropertyPage() {
  const [localities, projects] = await Promise.all([
    getLocalities(),
    getProjectsForSelect(),
  ]);

  return <PropertyForm localities={localities} projects={projects} mode="create" />;
}
