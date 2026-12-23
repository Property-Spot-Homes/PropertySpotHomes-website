import React from 'react';
import { getProperties } from '@/lib/api/properties';
import { PropertiesTable } from '@/components/admin/PropertiesTable';

export const dynamic = 'force-dynamic';

export default async function AdminPropertiesPage() {
  const { properties } = await getProperties({
    status: 'all',
    pageSize: 200,
  });

  return <PropertiesTable initialProperties={properties} />;
}
