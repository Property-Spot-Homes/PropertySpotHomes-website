import React from 'react';
import { notFound } from 'next/navigation';
import { getPropertyById } from '@/lib/api/properties';
import { getLocalities } from '@/lib/api/localities';
import { getProjectsForSelect } from '@/lib/api/projects-admin';
import { PropertyForm } from '@/components/admin/PropertyForm';

export const dynamic = 'force-dynamic';

interface EditPropertyPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditPropertyPage({ params }: EditPropertyPageProps) {
  const { id } = await params;
  const [property, localities, projects] = await Promise.all([
    getPropertyById(id),
    getLocalities(),
    getProjectsForSelect(),
  ]);

  if (!property) {
    notFound();
  }

  return (
    <PropertyForm
      initialData={property}
      localities={localities}
      projects={projects}
      mode="edit"
    />
  );
}
