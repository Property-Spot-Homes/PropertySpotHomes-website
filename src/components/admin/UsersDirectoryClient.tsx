'use client';

import React, { useState } from 'react';
import { Search, Mail, Phone, Shield, User, CheckCircle2, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import type { DirectoryUser } from '@/lib/api/admin-users';

interface UsersDirectoryClientProps {
  users: DirectoryUser[];
  error?: string;
}

export function UsersDirectoryClient({ users, error }: UsersDirectoryClientProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'buyer'>('all');

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.phone.includes(searchTerm);
    const matchesRole =
      roleFilter === 'all' ||
      (roleFilter === 'admin' && u.isAdmin) ||
      (roleFilter === 'buyer' && !u.isAdmin);
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-ink">User Management</h1>
              <p className="text-body text-sm mt-1">
                Read-only directory of registered Supabase Auth accounts and admin roles
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted bg-surface px-3 py-1.5 rounded-full border border-border">
              <Shield className="w-3.5 h-3.5 text-brand-purple" />
              <span>{users.filter((u) => u.isAdmin).length} Admin(s)</span>
              <span>•</span>
              <span>{users.length} Total Accounts</span>
            </div>
          </div>

      {error && (
        <div className="p-4 bg-error-light/30 border border-error/30 rounded-lg text-sm text-error">
          Failed to fetch Supabase Auth users: {error}
        </div>
      )}

      {/* Role Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'admin', 'buyer'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setRoleFilter(tab)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
              roleFilter === tab
                ? 'bg-brand-orange text-white'
                : 'bg-surface text-body hover:text-ink border border-border'
            }`}
          >
            {tab === 'all' ? 'All Users' : tab === 'admin' ? 'Admins' : 'Registered Buyers'} (
            {tab === 'all'
              ? users.length
              : tab === 'admin'
              ? users.filter((u) => u.isAdmin).length
              : users.filter((u) => !u.isAdmin).length}
            )
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-lg border border-border">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            className="w-full pl-9 pr-4 py-2 bg-surface border border-transparent rounded-md text-sm focus:outline-none focus:border-brand-orange focus:bg-white transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="text-xs text-muted">
          Showing <span className="font-semibold text-ink">{filteredUsers.length}</span> accounts
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface text-ink font-semibold border-b border-border">
              <tr>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Contact Info</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Verification</th>
                <th className="px-6 py-4">Joined</th>
                <th className="px-6 py-4">Last Sign In</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <p className="text-ink font-semibold">No matching users found.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id} className="border-b border-border hover:bg-surface/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-ink">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-brand flex items-center justify-center text-white shrink-0">
                          {u.isAdmin ? <Shield className="w-4 h-4" /> : <User className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="font-semibold text-ink">{u.name}</p>
                          <p className="text-[11px] text-muted font-mono">{u.id.slice(0, 8)}…</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1 text-body text-xs">
                        <div className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-muted" />
                          <span>{u.email}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-muted" />
                          <span>{u.phone}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {u.isAdmin ? (
                        <Badge variant="featured" className="bg-brand-purple/10 text-brand-purple">
                          Admin ({u.adminRole || 'admin'})
                        </Badge>
                      ) : (
                        <Badge variant="outline">Buyer</Badge>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {u.emailConfirmed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                          <Clock className="w-3.5 h-3.5" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-body text-xs">
                      {new Date(u.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-body text-xs">
                      {u.lastSignInAt
                        ? new Date(u.lastSignInAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Never'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

