import React from 'react';
import { getAdminInsightsWorkspaceData } from '@/lib/api/insights-config-admin';
import { InsightsAdminClient } from '@/components/admin/InsightsAdminClient';

export const dynamic = 'force-dynamic';

export default async function AdminPagesInsightsPage() {
  const initialData = await getAdminInsightsWorkspaceData();
  return <InsightsAdminClient initialData={initialData} />;
}
