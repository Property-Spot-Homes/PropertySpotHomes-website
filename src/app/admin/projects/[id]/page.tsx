import React from 'react';
import { notFound } from 'next/navigation';
import { getAdminProjectDetail } from '@/lib/api/projects-admin';
import { getAdminDevelopers } from '@/lib/api/developers-admin';
import { getLocalities } from '@/lib/api/localities';
import { ProjectWizardForm } from '@/components/admin/ProjectWizardForm';

export const dynamic = 'force-dynamic';

interface EditAdminProjectPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditAdminProjectPage({ params }: EditAdminProjectPageProps) {
  const { id } = await params;
  const [detail, developers, localities] = await Promise.all([
    getAdminProjectDetail(id),
    getAdminDevelopers(),
    getLocalities(),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <ProjectWizardForm
      initialData={detail}
      developers={developers}
      localities={localities}
      mode="edit"
    />
  );
}
