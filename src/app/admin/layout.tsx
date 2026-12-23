import React from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminNavbar } from '@/components/layout/AdminNavbar';
import { AdminAiChatWidget } from '@/components/admin/AdminAiChatWidget';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/?auth=login&redirect=/admin/dashboard');
  }

  const { data: adminRecord } = await supabase
    .from('admin_users')
    .select('id, role')
    .eq('id', user.id)
    .maybeSingle();

  if (!adminRecord) {
    redirect('/?error=unauthorized_admin');
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col font-body antialiased pt-4">
      <AdminNavbar />
      <main className="flex-1 w-full max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        {children}
      </main>
      <AdminAiChatWidget />
    </div>
  );
}
