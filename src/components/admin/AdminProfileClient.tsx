'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  ShieldCheck,
  Mail,
  KeyRound,
  FolderKanban,
  Building2,
  MessageSquare,
  LifeBuoy,
  Users,
  Settings,
  Globe,
  ExternalLink,
  LogOut,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Copy,
  Check,
  Camera,
  Trash2,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { createClient } from '@/utils/supabase/client';

export interface AdminProfileData {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  role: string;
  createdAt: string;
  lastSignInAt: string | null;
  emailConfirmed: boolean;
  stats: {
    totalProjects: number;
    totalProperties: number;
    newEnquiries: number;
    openTickets: number;
  };
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(dateStr: string | null): string {
  if (!dateStr) return 'First session';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminProfileClient({ initialData }: { initialData: AdminProfileData }) {
  const router = useRouter();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(initialData.name);
  const [phone, setPhone] = useState(initialData.phone);
  const [avatarUrl, setAvatarUrl] = useState(initialData.avatarUrl || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const avatarInputRef = React.useRef<HTMLInputElement>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const initials = (fullName || initialData.email || 'A')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const isOwner = initialData.role.toLowerCase() === 'owner';

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(initialData.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/profile/avatar', { method: 'POST', body: formData });
      const json = await res.json();
      if (!res.ok || !json.success || !json.publicUrl) {
        throw new Error(json.error || 'Upload failed');
      }
      const prevUrl = avatarUrl;
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        data: { avatar_url: json.publicUrl },
      });
      if (error) throw error;
      setAvatarUrl(json.publicUrl);
      if (prevUrl) {
        void fetch('/api/profile/avatar', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ avatarUrl: prevUrl }),
        }).catch(() => {});
      }
      toast({
        title: 'Profile photo updated',
        description: 'Your admin profile image has been saved.',
        type: 'success',
      });
      router.refresh();
    } catch (err: any) {
      toast({
        title: 'Upload failed',
        description: err?.message || 'Could not upload profile photo.',
        type: 'error',
      });
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  const handleRemoveAvatar = async () => {
    if (!avatarUrl) return;
    setUploadingAvatar(true);
    try {
      const prevUrl = avatarUrl;
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        data: { avatar_url: '' },
      });
      if (error) throw error;
      setAvatarUrl('');
      void fetch('/api/profile/avatar', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: prevUrl }),
      }).catch(() => {});
      toast({
        title: 'Profile photo removed',
        type: 'success',
      });
      router.refresh();
    } catch (err: any) {
      toast({
        title: 'Failed to remove photo',
        description: err?.message || 'Please try again.',
        type: 'error',
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      toast({
        title: 'Display name required',
        description: 'Please enter your name before saving.',
        type: 'error',
      });
      return;
    }

    setSavingProfile(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: trimmedName,
          name: trimmedName,
          phone: phone.trim(),
        },
      });
      if (error) throw error;

      toast({
        title: 'Admin profile updated',
        description: 'Your display details have been saved.',
        type: 'success',
      });
      router.refresh();
    } catch (err: any) {
      toast({
        title: 'Update failed',
        description: err?.message || 'Could not update profile details.',
        type: 'error',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast({
        title: 'Password too short',
        description: 'Password must be at least 8 characters long.',
        type: 'error',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({
        title: 'Passwords do not match',
        description: 'Please confirm the exact same new password.',
        type: 'error',
      });
      return;
    }

    setSavingPassword(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      setNewPassword('');
      setConfirmPassword('');
      toast({
        title: 'Password updated',
        description: 'Your admin account password has been changed.',
        type: 'success',
      });
    } catch (err: any) {
      toast({
        title: 'Password update failed',
        description: err?.message || 'Could not update password.',
        type: 'error',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  const statCards = [
    {
      label: 'Projects',
      value: initialData.stats.totalProjects,
      href: '/admin/projects',
      icon: FolderKanban,
      color: 'text-brand-purple bg-brand-purple/10',
    },
    {
      label: 'Total Listings',
      value: initialData.stats.totalProperties,
      href: '/admin/properties',
      icon: Building2,
      color: 'text-brand-orange bg-brand-orange/10',
    },
    {
      label: 'New Enquiries',
      value: initialData.stats.newEnquiries,
      href: '/admin/enquiries',
      icon: MessageSquare,
      color: 'text-emerald-700 bg-emerald-100',
    },
    {
      label: 'Open Tickets',
      value: initialData.stats.openTickets,
      href: '/admin/support',
      icon: LifeBuoy,
      color: 'text-amber-700 bg-amber-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
        <div className="h-24 sm:h-28 bg-gradient-brand flex items-center justify-end px-6 sm:px-8">
          <span className="text-white/90 font-heading font-extrabold text-lg sm:text-2xl tracking-wide select-none">
            Property Spot Homes
          </span>
        </div>
        <div className="px-6 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 relative z-10">
            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
              <div className="relative group shrink-0">
                <div className="h-20 w-20 rounded-2xl bg-ink text-white border-4 border-white shadow-lg flex items-center justify-center text-2xl font-extrabold font-heading overflow-hidden">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarUrl} alt={fullName || 'Admin'} className="h-full w-full object-cover" />
                  ) : (
                    initials || 'A'
                  )}
                </div>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
                <div className="mt-1.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-border bg-white text-[11px] font-semibold text-ink hover:bg-surface shadow-sm"
                  >
                    {uploadingAvatar ? <Loader2 className="w-3 h-3 animate-spin" /> : <Camera className="w-3 h-3 text-brand-orange" />}
                    {avatarUrl ? 'Change' : 'Upload'}
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={handleRemoveAvatar}
                      className="p-1 rounded-md border border-border bg-white text-error hover:bg-error/10 shadow-sm"
                      title="Remove photo"
                      aria-label="Remove profile photo"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="pt-2 sm:pt-12">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-extrabold font-heading text-ink">
                    {fullName || 'Admin'}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                      isOwner
                        ? 'bg-brand-purple/10 text-brand-purple'
                        : 'bg-brand-orange/10 text-brand-orange'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {isOwner ? 'Owner' : 'Editor'}
                  </span>
                </div>
                <p className="text-sm text-body flex items-center gap-1.5 mt-0.5">
                  <Mail className="w-3.5 h-3.5 text-muted" />
                  {initialData.email}
                  {initialData.emailConfirmed && (
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700 ml-1">
                      <CheckCircle2 className="w-3 h-3" /> Verified
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap sm:pb-1">
              <Link
                href="/admin/dashboard"
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-border bg-surface text-ink hover:bg-gray-100 transition-colors"
              >
                Back to Dashboard
              </Link>
              <Button variant="outline" size="sm" onClick={handleLogout} className="text-error border-error/25 hover:bg-error/5">
                <LogOut className="w-3.5 h-3.5 mr-1.5" />
                Sign Out
              </Button>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-body">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted shrink-0" />
              <span>
                Member since <strong className="text-ink">{formatDate(initialData.createdAt)}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-muted shrink-0" />
              <span>
                Last sign-in <strong className="text-ink">{formatDateTime(initialData.lastSignInAt)}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted">Admin ID:</span>
              <code className="text-[11px] bg-surface px-2 py-0.5 rounded border border-border font-mono truncate max-w-[180px]">
                {initialData.id}
              </code>
              <button
                type="button"
                onClick={handleCopyId}
                className="p-1 rounded hover:bg-surface text-muted hover:text-ink"
                title="Copy Admin ID"
              >
                {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Operational Snapshot */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((item) => (
          <Link key={item.label} href={item.href} className="group">
            <Card className="p-4 hover:border-brand-orange/40 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-muted">{item.label}</span>
                <span className={`p-2 rounded-lg ${item.color}`}>
                  <item.icon className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-extrabold font-heading text-ink group-hover:text-brand-orange transition-colors">
                {item.value}
              </p>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Details Form */}
        <Card hoverEffect={false} className="p-6 lg:col-span-2">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border">
            <User className="w-5 h-5 text-brand-orange" />
            <h2 className="text-lg font-bold text-ink">Admin Account Details</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                required
              />
              <Input
                label="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Input
                  label="Admin Email"
                  value={initialData.email}
                  disabled
                />
                <p className="mt-1 text-xs text-muted">
                  Email changes are managed through Supabase Auth.
                </p>
              </div>
              <div>
                <Input
                  label="Assigned Role"
                  value={isOwner ? 'Owner (Full Access)' : 'Editor (Content & Leads)'}
                  disabled
                />
                <p className="mt-1 text-xs text-muted">
                  Roles are controlled via public.admin_users.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" variant="primary" disabled={savingProfile}>
                {savingProfile && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save Profile Changes
              </Button>
            </div>
          </form>
        </Card>

        {/* Quick Admin Shortcuts */}
        <Card hoverEffect={false} className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border">
              <ShieldCheck className="w-5 h-5 text-brand-purple" />
              <h2 className="text-lg font-bold text-ink">Admin Shortcuts</h2>
            </div>

            <div className="space-y-2">
              {isOwner && (
                <Link
                  href="/admin/users"
                  className="flex items-center justify-between p-3 rounded-xl border border-border hover:bg-surface transition-colors text-sm font-semibold text-ink"
                >
                  <span className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-brand-purple" />
                    Registered Users & Team
                  </span>
                  <span className="text-xs text-muted">&rarr;</span>
                </Link>
              )}
              <Link
                href="/admin/site-settings"
                className="flex items-center justify-between p-3 rounded-xl border border-border hover:bg-surface transition-colors text-sm font-semibold text-ink"
              >
                <span className="flex items-center gap-2.5">
                  <Settings className="w-4 h-4 text-brand-orange" />
                  Site Settings & Branding
                </span>
                <span className="text-xs text-muted">&rarr;</span>
              </Link>
              <Link
                href="/admin/support"
                className="flex items-center justify-between p-3 rounded-xl border border-border hover:bg-surface transition-colors text-sm font-semibold text-ink"
              >
                <span className="flex items-center gap-2.5">
                  <LifeBuoy className="w-4 h-4 text-amber-600" />
                  Support Tickets
                </span>
                <span className="text-xs text-muted">&rarr;</span>
              </Link>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl border border-border hover:bg-surface transition-colors text-sm font-semibold text-ink"
              >
                <span className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-emerald-600" />
                  Open Public Website
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-muted" />
              </a>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-border text-xs text-muted">
            Looking for your personal buyer saved-homes view?{' '}
            <Link href="/profile" className="text-brand-orange font-semibold hover:underline">
              Open Buyer Profile
            </Link>
          </div>
        </Card>
      </div>

      {/* Password & Security */}
      <Card hoverEffect={false} className="p-6">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-brand-purple" />
            <h2 className="text-lg font-bold text-ink">Password & Security</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords(!showPasswords)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
          >
            {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showPasswords ? 'Hide' : 'Show'}
          </button>
        </div>

        <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <Input
            label="New Password"
            type={showPasswords ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
          />
          <Input
            label="Confirm New Password"
            type={showPasswords ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            autoComplete="new-password"
          />
          <div>
            <Button type="submit" variant="secondary" disabled={savingPassword} className="w-full sm:w-auto">
              {savingPassword && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
