import React from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';
import { AdminProfileClient, type AdminProfileData } from '@/components/admin/AdminProfileClient';

export const dynamic = 'force-dynamic';

export default async function AdminProfilePage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/?auth=login&redirect=/admin/profile');
  }

  const [
    { data: adminRecord },
    { count: totalProjects },
    { count: totalProperties },
    { count: newEnquiries },
    { count: openTickets },
  ] = await Promise.all([
    supabase.from('admin_users').select('role').eq('id', user.id).maybeSingle(),
    supabase.from('projects').select('*', { count: 'exact', head: true }),
    supabase.from('properties').select('*', { count: 'exact', head: true }),
    supabase.from('enquiries').select('*', { count: 'exact', head: true }).eq('status', 'new'),
    (supabase as any)
      .from('support_tickets')
      .select('*', { count: 'exact', head: true })
      .in('status', ['open', 'in_progress']),
  ]);

  if (!adminRecord) {
    redirect('/?error=unauthorized_admin');
  }

  const name =
    (user.user_metadata?.full_name as string) ||
    (user.user_metadata?.name as string) ||
    user.email?.split('@')[0] ||
    'Admin';

  const initialData: AdminProfileData = {
    id: user.id,
    name,
    email: user.email || '',
    phone: user.phone || (user.user_metadata?.phone as string) || '',
    avatarUrl: (user.user_metadata?.avatar_url as string) || '',
    role: adminRecord.role || 'editor',
    createdAt: user.created_at,
    lastSignInAt: user.last_sign_in_at ?? null,
    emailConfirmed: Boolean(user.email_confirmed_at),
    stats: {
      totalProjects: totalProjects ?? 0,
      totalProperties: totalProperties ?? 0,
      newEnquiries: newEnquiries ?? 0,
      openTickets: openTickets ?? 0,
    },
  };

  return <AdminProfileClient initialData={initialData} />;
}
