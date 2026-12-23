import React from 'react';
import { getEnquiries } from '@/lib/api/enquiries';
import { AdminEnquiriesClient } from '@/components/admin/AdminEnquiriesClient';

export const dynamic = 'force-dynamic';

export default async function EnquiriesPage() {
  const res = await getEnquiries({ pageSize: 150, sortBy: 'created_at-desc' });
  return <AdminEnquiriesClient initialEnquiries={res.enquiries} />;
}
