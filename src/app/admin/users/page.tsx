import React from 'react';
import { listRegisteredUsers } from '@/lib/api/admin-users';
import { UsersDirectoryClient } from '@/components/admin/UsersDirectoryClient';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const { users, error } = await listRegisteredUsers();
  return <UsersDirectoryClient users={users} error={error} />;
}
