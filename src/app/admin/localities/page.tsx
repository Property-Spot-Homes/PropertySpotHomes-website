import React from 'react';
import { getLocalities } from '@/lib/api/localities';
import { LocalitiesTable } from '@/components/admin/LocalitiesTable';

export const dynamic = 'force-dynamic';

export default async function AdminLocalitiesPage() {
  const localities = await getLocalities();

  return <LocalitiesTable initialLocalities={localities} />;
}
