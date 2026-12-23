import React from 'react';
import { getAdminInsightsDataWorkspace } from '@/lib/api/insights-data-admin';
import { InsightsDataAdminClient } from '@/components/admin/InsightsDataAdminClient';

export const dynamic = 'force-dynamic';

export default async function AdminPagesInsightsDataPage() {
  const initialWorkspace = await getAdminInsightsDataWorkspace();
  return <InsightsDataAdminClient initialWorkspace={initialWorkspace} />;
}
