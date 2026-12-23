import React from 'react';
import { getAdminDevelopers } from '@/lib/api/developers-admin';
import { getLocalities } from '@/lib/api/localities';
import { ProjectWizardForm } from '@/components/admin/ProjectWizardForm';

export const dynamic = 'force-dynamic';

export default async function NewAdminProjectPage() {
  const [developers, localities] = await Promise.all([
    getAdminDevelopers(),
    getLocalities(),
  ]);

  return (
    <ProjectWizardForm
      developers={developers}
      localities={localities}
      mode="create"
    />
  );
}
