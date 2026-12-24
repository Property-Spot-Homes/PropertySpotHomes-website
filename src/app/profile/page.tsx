'use client';

import React, { Suspense, useState, useEffect, useTransition } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { User, Shield, Heart, Clock, Settings, LogOut, MessageSquare, Bell, Lock, Search, Calendar, MapPin, CheckSquare, X, Scale, Trash2, Camera, Loader2, LifeBuoy } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, buttonVariants, cn } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { Skeleton } from '@/components/ui/Skeleton';
import { PropertyCard } from '@/components/home/PropertyCard';
import { UserHelpAndSupportTab } from '@/components/profile/UserHelpAndSupportTab';
import { getUserEnquiries } from '@/lib/api/enquiries';
import { getSavedProperties, toggleSaveProperty } from '@/lib/api/saved-properties';
import { getSavedSearches, updateSavedSearchFilters, deleteSavedSearch } from '@/lib/api/saved-searches';
import { getNotificationPreferences, updateNotificationPreferences } from '@/lib/api/notifications';
import { getUserSupportTickets, type SupportTicket } from '@/lib/api/support-tickets';
import { PROPERTY_CATEGORY_OPTIONS, PROPERTY_CATEGORY_VALUES } from '@/lib/utils/property-types';
import { createClient } from '@/utils/supabase/client';
import type { Property, Enquiry, SavedSearch, PropertyCategory } from '@/lib/types';

type Tab = 'profile' | 'saved_properties' | 'enquiries' | 'saved_searches' | 'support';
type PropertyIntent = 'buy' | 'rent' | 'invest' | '';

const isPropertyCategory = (value: unknown): value is PropertyCategory =>
  typeof value === 'string' && (PROPERTY_CATEGORY_VALUES as readonly string[]).includes(value);

function getSavedSearchHref(filters: Record<string, unknown>) {
  const params = new URLSearchParams();
  const supportedFilters = [
    'q', 'locality', 'config', 'propertyType', 'possession', 'maxPrice', 'minPrice',
    'minArea', 'maxArea', 'furnishing', 'parking', 'bathrooms', 'saleType', 'sort',
  ] as const;

  for (const key of supportedFilters) {
    const value = filters[key];
    if (typeof value === 'string' && value.trim()) params.set(key, value);
    if (typeof value === 'number' && Number.isFinite(value)) params.set(key, String(value));
  }

  const configuration = filters.config ?? filters.configuration;
  if (typeof configuration === 'string' && configuration.trim()) {
    params.set('config', configuration);
  }

  const listingType = filters.type ?? filters.listingType;
  const route = listingType === 'rent' ? '/rent' : '/buy';
  const query = params.toString();
  return query ? `${route}?${query}` : route;
}

function UserProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [isMounted, setIsMounted] = useState(false);
  const [isBuyerDataLoading, setIsBuyerDataLoading] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userData, setUserData] = useState<{ email?: string; name?: string; createdAt?: string; avatarUrl?: string } | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = React.useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<Tab>('profile');

  // Profile Form State
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileCity, setProfileCity] = useState('Mumbai');
  const [propertyIntent, setPropertyIntent] = useState<PropertyIntent>('');
  const [propertyCategory, setPropertyCategory] = useState<PropertyCategory | ''>('');
  const [minimumBudget, setMinimumBudget] = useState('');
  const [maximumBudget, setMaximumBudget] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password Form State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Notification Preferences State (wired to DB)
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyWhatsapp, setNotifyWhatsapp] = useState(true);

  // Saved Searches — from DB
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);

  // Compare feature state
  const [selectedProps, setSelectedProps] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [expandedEnquiryId, setExpandedEnquiryId] = useState<string | null>(null);

  // Buyer data — from DB
  const [savedProperties, setSavedProperties] = useState<Property[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);

  useEffect(() => {
    const requestedTab = searchParams.get('tab');
    if (requestedTab === 'support') {
      router.replace('/support');
      return;
    }
    if (
      requestedTab === 'enquiries' ||
      requestedTab === 'saved_properties' ||
      requestedTab === 'saved_searches' ||
      requestedTab === 'profile'
    ) {
      setActiveTab(requestedTab);
    } else if (requestedTab === null) {
      setActiveTab('profile');
    }
  }, [searchParams, router]);

  useEffect(() => {
    const fetchSession = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        router.push('/?auth=login&redirect=/profile');
        return;
      }

      const fullName = (data.user.user_metadata?.full_name as string) || '';
      const phone = (data.user.user_metadata?.phone as string) || '';
      const city = (data.user.user_metadata?.city as string) || 'Mumbai';
      const storedPreferences = data.user.user_metadata?.property_preferences;
      const propertyPreferences =
        storedPreferences && typeof storedPreferences === 'object' && !Array.isArray(storedPreferences)
          ? storedPreferences as Record<string, unknown>
          : {};

      setUserData({
        email: data.user.email,
        name: fullName || 'User',
        createdAt: data.user.created_at,
        avatarUrl: (data.user.user_metadata?.avatar_url as string) || '',
      });
      setProfileName(fullName);
      setProfilePhone(phone);
      setProfileCity(city);
      const storedIntent = propertyPreferences.intent;
      setPropertyIntent(
        storedIntent === 'buy' || storedIntent === 'rent' || storedIntent === 'invest'
          ? storedIntent
          : ''
      );
      const storedCategory = propertyPreferences.property_type;
      setPropertyCategory(isPropertyCategory(storedCategory) ? storedCategory : '');
      setMinimumBudget(
        typeof propertyPreferences.min_budget === 'number' || typeof propertyPreferences.min_budget === 'string'
          ? String(propertyPreferences.min_budget)
          : ''
      );
      setMaximumBudget(
        typeof propertyPreferences.max_budget === 'number' || typeof propertyPreferences.max_budget === 'string'
          ? String(propertyPreferences.max_budget)
          : ''
      );

      setIsLoggedIn(true);

      const { data: adminData, error: adminError } = await supabase.from('admin_users').select('role').eq('id', data.user.id).single();
      console.log('Admin check result:', { adminData, adminError, userId: data.user.id });
      const role = adminData ? 'admin' : 'user';
      setUserRole(role);
      setIsMounted(true);

      // Load buyer-specific data from DB (only for non-admin buyers)
      if (!adminData) {
        setIsBuyerDataLoading(true);
        try {
          const [enquiriesData, savedPropsData, savedSearchesData, notifPrefs, ticketsData] = await Promise.all([
            getUserEnquiries(),
            getSavedProperties(),
            getSavedSearches(),
            getNotificationPreferences(),
            getUserSupportTickets(),
          ]);
          setEnquiries(enquiriesData);
          setSavedProperties(savedPropsData);
          setSavedSearches(savedSearchesData);
          setSupportTickets(ticketsData);
          if (notifPrefs) {
            setNotifyEmail(notifPrefs.email_alerts);
          }
        } catch (err) {
          console.error('Error loading profile data:', err);
        } finally {
          setIsBuyerDataLoading(false);
        }
      }
    };
    fetchSession();
  }, [router]);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    const parseBudget = (value: string): number | null | undefined => {
      if (!value.trim()) return null;
      const parsed = Number(value);
      return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
    };

    const minBudget = parseBudget(minimumBudget);
    const maxBudget = parseBudget(maximumBudget);
    if (
      minBudget === undefined ||
      maxBudget === undefined ||
      (minBudget !== null && maxBudget !== null && minBudget > maxBudget)
    ) {
      toast({
        title: 'Check your budget range',
        description: 'Enter whole INR amounts, with the minimum no higher than the maximum.',
        type: 'error',
      });
      return;
    }

    setIsSavingProfile(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: profileName.trim(),
          phone: profilePhone.trim(),
          city: profileCity.trim(),
          property_preferences: {
            intent: propertyIntent || null,
            property_type: propertyCategory || null,
            min_budget: minBudget,
            max_budget: maxBudget,
          },
        },
      });

      if (error) {
        toast({
          title: 'Update Failed',
          description: error.message || 'Could not update profile information.',
          type: 'error',
        });
      } else {
        setUserData((prev) => ({
          ...prev,
          name: profileName.trim() || 'User',
        }));
        toast({
          title: 'Profile Updated',
          description: 'Your profile information has been saved successfully.',
          type: 'success',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'An unexpected error occurred.',
        type: 'error',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 8) {
      toast({
        title: 'Invalid Password',
        description: 'New password must be at least 8 characters long.',
        type: 'error',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({
        title: 'Passwords Mismatch',
        description: 'New password and confirmation password do not match.',
        type: 'error',
      });
      return;
    }

    setIsSavingPassword(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        toast({
          title: 'Password Update Failed',
          description: error.message || 'Could not change password.',
          type: 'error',
        });
      } else {
        setNewPassword('');
        setConfirmPassword('');
        toast({
          title: 'Password Updated',
          description: 'Your password has been changed successfully.',
          type: 'success',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'An unexpected error occurred.',
        type: 'error',
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleEmailNotificationToggle = () => {
    const newValue = !notifyEmail;
    setNotifyEmail(newValue);
    startTransition(async () => {
      const result = await updateNotificationPreferences({ email_alerts: newValue });
      if (!result.success) {
        setNotifyEmail(!newValue); // revert on failure
        toast({ title: 'Error', description: 'Could not update notification preferences.', type: 'error' });
      } else {
        toast({ title: 'Preferences Saved', description: `Email notifications ${newValue ? 'enabled' : 'disabled'}.`, type: 'success' });
      }
    });
  };

  const toggleSearchNotification = (search: SavedSearch) => {
    const newValue = !Boolean(search.filters.notifyNewMatches);
    setSavedSearches(prev => prev.map(s => s.id === search.id ? { ...s, filters: { ...s.filters, notifyNewMatches: newValue } } : s));
    startTransition(async () => {
      const result = await updateSavedSearchFilters(search.id, { ...search.filters, notifyNewMatches: newValue });
      if (!result.success) {
        setSavedSearches(prev => prev.map(s => s.id === search.id ? { ...s, filters: { ...s.filters, notifyNewMatches: !newValue } } : s));
        toast({ title: 'Error', description: 'Could not update search alert.', type: 'error' });
      }
    });
  };

  const handleDeleteSearch = (id: string) => {
    setSavedSearches(prev => prev.filter(s => s.id !== id));
    startTransition(async () => {
      const result = await deleteSavedSearch(id);
      if (!result.success) {
        toast({ title: 'Error', description: 'Could not delete saved search.', type: 'error' });
        // Re-fetch to restore
        const fresh = await getSavedSearches();
        setSavedSearches(fresh);
      } else {
        toast({ title: 'Deleted', description: 'Saved search removed.', type: 'info' });
      }
    });
  };

  const handleUnsaveProperty = (propertyId: string) => {
    setSavedProperties(prev => prev.filter(p => p.id !== propertyId));
    startTransition(async () => {
      const result = await toggleSaveProperty(propertyId);
      if (!result.success) {
        toast({ title: 'Error', description: 'Could not remove property from saved list.', type: 'error' });
        // Re-fetch to restore
        const fresh = await getSavedProperties();
        setSavedProperties(fresh);
      } else {
        toast({ title: 'Removed', description: 'Property removed from saved list.', type: 'info' });
      }
    });
  };

  const togglePropertySelection = (id: string) => {
    setSelectedProps(prev => {
      if (prev.includes(id)) {
        return prev.filter(pId => pId !== id);
      }
      if (prev.length >= 3) {
        toast({ title: 'Limit Reached', description: 'You can only compare up to 3 properties at a time.', type: 'error' });
        return prev;
      }
      return [...prev, id];
    });
  };

  if (!isMounted) {
    return (
      <div className="min-h-[80vh] bg-surface py-12 px-4">
        <div className="max-w-4xl mx-auto space-y-8">
          <Skeleton className="h-32 w-full rounded-2xl" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-4">
              <Skeleton className="h-64 w-full rounded-2xl" />
            </div>
            <div className="lg:col-span-2">
              <Skeleton className="h-96 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) return null;

  const isAdmin = userRole === 'admin';
  const recentlyViewed: Property[] = []; // No recently viewed tracking yet
  const comparedProperties = savedProperties.filter(p => selectedProps.includes(p.id));

  const renderProfileAndSecurity = () => (
    <div className="space-y-6 w-full">
      <Card hoverEffect={false} className="p-6 sm:p-8">
        <h2 className="text-lg font-bold text-ink mb-6 flex items-center gap-2">
          <Settings className="w-5 h-5 text-brand-orange" />
          Edit Profile
        </h2>
        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              placeholder="Your full name"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              required
            />
            <Input
              label="Email"
              type="email"
              value={userData?.email || ''}
              disabled
              className="opacity-70 cursor-not-allowed bg-surface"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Phone Number"
              type="tel"
              inputMode="numeric"
              placeholder="+91 9876543210"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
            />
            <Input
              label="City"
              placeholder="e.g. Mumbai"
              value={profileCity}
              onChange={(e) => setProfileCity(e.target.value)}
            />
          </div>
          <div className="space-y-4 border-t border-border pt-5">
            <div>
              <h3 className="text-sm font-bold text-ink">
                Property Preferences <span className="font-normal text-muted">(Optional)</span>
              </h3>
              <p className="mt-1 text-xs text-body">
                Help us tailor property suggestions. You can leave these blank or update them anytime.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="I’m looking to"
                value={propertyIntent}
                onChange={(e) => setPropertyIntent(e.target.value as PropertyIntent)}
                options={[
                  { label: 'Choose an option', value: '' },
                  { label: 'Buy a home', value: 'buy' },
                  { label: 'Rent a home', value: 'rent' },
                  { label: 'Invest in property', value: 'invest' },
                ]}
              />
              <Select
                label="Preferred property type"
                value={propertyCategory}
                onChange={(e) => setPropertyCategory(e.target.value as PropertyCategory | '')}
                options={[
                  { label: 'Any type', value: '' },
                  ...PROPERTY_CATEGORY_OPTIONS,
                ]}
              />
              <Input
                label="Minimum budget (INR)"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                placeholder="Optional minimum"
                value={minimumBudget}
                onChange={(e) => setMinimumBudget(e.target.value)}
              />
              <Input
                label="Maximum budget (INR)"
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                placeholder="Optional maximum"
                value={maximumBudget}
                onChange={(e) => setMaximumBudget(e.target.value)}
              />
            </div>
          </div>
          <div className="pt-4 flex justify-end">
            <Button variant="primary" type="submit" disabled={isSavingProfile}>
              {isSavingProfile ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>

      <Card hoverEffect={false} className="p-6 sm:p-8">
        <h2 className="text-lg font-bold text-ink mb-6 flex items-center gap-2">
          <Lock className="w-5 h-5 text-brand-orange" />
          Password & Security
        </h2>
        <form onSubmit={handleSavePassword} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="New Password"
              type="password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <Input
              label="Confirm New Password"
              type="password"
              placeholder="Repeat new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <div className="pt-4 flex justify-end">
            <Button variant="outline" type="submit" disabled={isSavingPassword}>
              {isSavingPassword ? 'Updating...' : 'Change Password'}
            </Button>
          </div>
        </form>
      </Card>

      <Card hoverEffect={false} className="p-6 sm:p-8">
        <h2 className="text-lg font-bold text-ink mb-6 flex items-center gap-2">
          <Bell className="w-5 h-5 text-brand-orange" />
          Notification Preferences
        </h2>
        <div className="space-y-4">
          <p className="text-sm text-body mb-4">
            {isAdmin ? 'Notify me when a new enquiry comes in:' : 'Notify me about new listings matching my saved searches:'}
          </p>
          <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-border">
            <div className="flex flex-col">
              <span className="font-semibold text-ink text-sm">Email Notifications</span>
              <span className="text-xs text-muted">Receive updates via email</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={notifyEmail} onChange={handleEmailNotificationToggle} disabled={isPending} />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-orange"></div>
            </label>
          </div>
          <div className="flex items-center justify-between p-4 bg-surface rounded-xl border border-border">
            <div className="flex flex-col">
              <span className="font-semibold text-ink text-sm">WhatsApp Notifications</span>
              <span className="text-xs text-muted">Receive instant updates on WhatsApp</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" checked={notifyWhatsapp} onChange={() => setNotifyWhatsapp(!notifyWhatsapp)} />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-orange"></div>
            </label>
          </div>
        </div>
      </Card>
    </div>
  );

  const renderStatusPill = (status: string) => {
    switch (status) {
      case 'new': return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-600 border border-slate-200">Under Review</span>;
      case 'contracted': return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-brand-orange/10 text-brand-orange border border-brand-orange/20">Agent Contacted</span>;
      case 'site_visit_scheduled': return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-brand-purple/10 text-brand-purple border border-brand-purple/20">Visit Scheduled</span>;
      case 'closed': return <span className="px-2.5 py-1 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">Completed</span>;
      default: return null;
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
      const prevUrl = userData?.avatarUrl;
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        data: { avatar_url: json.publicUrl },
      });
      if (error) throw error;
      setUserData((prev) => (prev ? { ...prev, avatarUrl: json.publicUrl } : prev));
      if (prevUrl) {
        void fetch('/api/profile/avatar', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ avatarUrl: prevUrl }),
        }).catch(() => {});
      }
      toast({
        title: 'Profile photo updated',
        description: 'Your profile image has been saved.',
        type: 'success',
      });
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
    const prevUrl = userData?.avatarUrl;
    if (!prevUrl) return;
    setUploadingAvatar(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        data: { avatar_url: '' },
      });
      if (error) throw error;
      setUserData((prev) => (prev ? { ...prev, avatarUrl: '' } : prev));
      void fetch('/api/profile/avatar', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: prevUrl }),
      }).catch(() => {});
      toast({ title: 'Profile photo removed', type: 'success' });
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

  const initials = (userData?.name || userData?.email || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const memberSinceLabel = userData?.createdAt
    ? new Date(userData.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : 'Recently';

  return (
    <div className="min-h-[80vh] bg-surface py-8 sm:py-12 px-4 relative">
      <div className={cn("mx-auto space-y-6 sm:space-y-8", isAdmin ? "max-w-3xl" : "max-w-6xl")}>

        {/* Profile Header Banner */}
        <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
          <div className="h-24 sm:h-28 bg-gradient-brand flex items-center justify-end px-6 sm:px-8">
            <span className="text-white/90 font-heading font-extrabold text-lg sm:text-2xl tracking-wide select-none">
              Property Spot Homes
            </span>
          </div>
          <div className="px-6 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 relative z-10">
              <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 text-center sm:text-left">
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-20 h-20 rounded-2xl bg-ink text-white border-4 border-white shadow-lg flex items-center justify-center text-2xl font-extrabold font-heading overflow-hidden">
                    {userData?.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={userData.avatarUrl} alt={userData.name || 'User'} className="w-full h-full object-cover" />
                    ) : (
                      initials || <User className="w-9 h-9" />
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
                      {userData?.avatarUrl ? 'Change' : 'Upload'}
                    </button>
                    {userData?.avatarUrl && (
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
                  <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                    <h1 className="text-2xl font-extrabold font-heading text-ink">
                      {userData?.name || 'User'}
                    </h1>
                    {isAdmin ? (
                      <span className="inline-flex items-center gap-1.5 bg-brand-purple/10 text-brand-purple text-xs font-bold px-3 py-1 rounded-full select-none">
                        <Shield className="w-3.5 h-3.5" />
                        Admin
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 bg-brand-orange/10 text-brand-orange text-xs font-bold px-3 py-1 rounded-full select-none">
                        <User className="w-3.5 h-3.5" />
                        Verified Buyer
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-body mt-0.5">{userData?.email || ''}</p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                {isAdmin ? (
                  <Link
                    href="/admin/profile"
                    className={buttonVariants({ variant: 'primary', size: 'sm' })}
                  >
                    Open Admin Profile
                  </Link>
                ) : (
                  <Link
                    href="/buy"
                    className={buttonVariants({ variant: 'primary', size: 'sm' })}
                  >
                    Explore Properties
                  </Link>
                )}
                <Button variant="outline" size="sm" onClick={handleLogout} className="shrink-0">
                  <LogOut className="w-4 h-4 mr-1.5" />
                  Logout
                </Button>
              </div>
            </div>

            {!isAdmin && (
              <div className="mt-6 pt-5 border-t border-border grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('saved_properties')}
                  className="text-left p-3 rounded-xl bg-surface hover:bg-brand-orange/5 border border-border/60 transition-colors"
                >
                  <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block">Saved Homes</span>
                  <span className="text-xl font-extrabold text-ink mt-0.5 block">{savedProperties.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('enquiries')}
                  className="text-left p-3 rounded-xl bg-surface hover:bg-brand-orange/5 border border-border/60 transition-colors"
                >
                  <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block">Enquiries Sent</span>
                  <span className="text-xl font-extrabold text-ink mt-0.5 block">{enquiries.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('saved_searches')}
                  className="text-left p-3 rounded-xl bg-surface hover:bg-brand-orange/5 border border-border/60 transition-colors"
                >
                  <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block">Saved Searches</span>
                  <span className="text-xl font-extrabold text-ink mt-0.5 block">{savedSearches.length}</span>
                </button>
                <div className="p-3 rounded-xl bg-surface border border-border/60">
                  <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block">Member Since</span>
                  <span className="text-xl font-extrabold text-ink mt-0.5 block">{memberSinceLabel}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {isAdmin ? (
          // Admin Layout (Single Column)
          <div className="w-full flex justify-center">
            {renderProfileAndSecurity()}
          </div>
        ) : (
          // Buyer Layout (Mobile Pill Tabs + Two Column Desktop)
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 xl:gap-8">
            {/* Mobile Horizontal Tabs */}
            <div className="flex lg:hidden overflow-x-auto gap-2 pb-1">
              {[
                { id: 'profile', name: 'Profile & Security', icon: Settings },
                { id: 'saved_properties', name: `Saved (${savedProperties.length})`, icon: Heart },
                { id: 'enquiries', name: `Enquiries (${enquiries.length})`, icon: MessageSquare },
                { id: 'saved_searches', name: `Searches (${savedSearches.length})`, icon: Search },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as Tab)}
                  className={cn(
                    "inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-full border shrink-0 transition-colors",
                    activeTab === item.id
                      ? "bg-gradient-brand text-white border-transparent shadow-sm"
                      : "bg-white text-ink border-border"
                  )}
                >
                  <item.icon className="w-3.5 h-3.5" />
                  {item.name}
                </button>
              ))}
              <Link
                href="/support"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-full border shrink-0 transition-colors bg-white text-ink border-border hover:border-brand-orange"
              >
                <LifeBuoy className="w-3.5 h-3.5" />
                Support
              </Link>
            </div>

            {/* Left: Quick Links Sidebar (Desktop) */}
            <div className="hidden lg:block space-y-4 lg:col-span-1">
              <Card hoverEffect={false} className="p-5 sticky top-24">
                <h3 className="font-bold text-ink mb-4 text-xs uppercase tracking-wider text-muted">Account Menu</h3>
                <nav className="space-y-1.5">
                  {[
                    { id: 'profile', name: 'Profile & Security', icon: Settings, count: null },
                    { id: 'saved_properties', name: 'Saved Properties', icon: Heart, count: savedProperties.length },
                    { id: 'enquiries', name: 'My Enquiries', icon: MessageSquare, count: enquiries.length },
                    { id: 'saved_searches', name: 'Saved Searches', icon: Search, count: savedSearches.length },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setActiveTab(item.id as Tab)}
                      className={cn(
                        "w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-xl transition-colors",
                        activeTab === item.id 
                          ? "bg-gradient-brand text-white shadow-sm" 
                          : "text-body hover:bg-surface hover:text-ink"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <item.icon className={cn("w-4 h-4", activeTab === item.id ? "text-white" : "text-muted")} />
                        {item.name}
                      </span>
                      {item.count !== null && (
                        <span
                          className={cn(
                            "text-[11px] font-bold px-2 py-0.5 rounded-full",
                            activeTab === item.id ? "bg-white/20 text-white" : "bg-surface text-muted"
                          )}
                        >
                          {item.count}
                        </span>
                      )}
                    </button>
                  ))}
                  <Link
                    href="/support"
                    className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-xl transition-colors text-body hover:bg-surface hover:text-ink"
                  >
                    <span className="flex items-center gap-2.5">
                      <LifeBuoy className="w-4 h-4 text-muted" />
                      Help &amp; Support
                    </span>
                    {supportTickets.length > 0 && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface text-muted">
                        {supportTickets.length}
                      </span>
                    )}
                  </Link>
                </nav>
              </Card>
            </div>

            {/* Right: Content Area */}
            <div className="lg:col-span-3">
              {activeTab === 'profile' && renderProfileAndSecurity()}
              
              {activeTab === 'saved_properties' && (
                <div className="space-y-8">
                  {/* Saved Properties Grid */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-bold text-ink flex items-center gap-2">
                        <Heart className="w-5 h-5 text-brand-orange fill-brand-orange/20" />
                        Saved Properties
                      </h2>
                      {selectedProps.length > 0 && (
                        <span className="text-sm font-medium text-brand-orange bg-brand-orange/10 px-3 py-1 rounded-full">
                          {selectedProps.length} Selected
                        </span>
                      )}
                    </div>
                    
                    <div className="flex flex-col gap-6">
                      {isBuyerDataLoading ? (
                        <Skeleton className="h-48 w-full rounded-xl" />
                      ) : savedProperties.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 px-4 bg-surface rounded-xl border border-dashed border-border text-center">
                          <Heart className="w-12 h-12 text-muted mb-4" />
                          <h3 className="text-lg font-bold text-ink">No saved properties yet</h3>
                          <p className="text-body text-sm max-w-md mt-2 mb-6">You haven&apos;t added any properties to your wishlist. Save properties you like to compare them later.</p>
                          <Link href="/buy" prefetch className={cn(buttonVariants({ variant: 'primary' }))}>
                            Browse Properties →
                          </Link>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          {savedProperties.map(property => (
                            <PropertyCard 
                              key={property.id} 
                              property={property} 
                              selectable={true}
                              selected={selectedProps.includes(property.id)}
                              onSelect={togglePropertySelection}
                              onUnsave={handleUnsaveProperty}
                              onShare={(id) => {
                                navigator.clipboard.writeText(`${window.location.origin}/property/${id}`);
                                toast({ title: 'Link Copied', description: 'Property link copied to clipboard.', type: 'success' });
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Recently Viewed Strip */}
                  {recentlyViewed.length > 0 && (
                    <div className="pt-6 border-t border-border">
                      <h3 className="text-sm font-bold text-ink uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-muted" />
                        Recently Viewed
                      </h3>
                      <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
                        {recentlyViewed.map(property => (
                          <div key={property.id} className="min-w-[280px] w-[280px] shrink-0 snap-start">
                            <PropertyCard property={property} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'enquiries' && (
                <Card hoverEffect={false} className="p-6 sm:p-8">
                  <h2 className="text-lg font-bold text-ink mb-6 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-brand-orange" />
                    My Enquiries
                  </h2>
                  <div className="space-y-4">
                    {isBuyerDataLoading ? (
                      <Skeleton className="h-40 w-full rounded-xl" />
                    ) : enquiries.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 px-4 bg-surface rounded-xl border border-dashed border-border text-center">
                        <MessageSquare className="w-12 h-12 text-muted mb-4" />
                        <h3 className="text-lg font-bold text-ink">No enquiries sent</h3>
                        <p className="text-body text-sm max-w-md mt-2 mb-6">You haven&apos;t made any property enquiries yet. Once you do, you can track their status here.</p>
                        <Link href="/buy" prefetch className={cn(buttonVariants({ variant: 'primary' }))}>
                          Browse Properties →
                        </Link>
                      </div>
                    ) : (
                      enquiries.map((enquiry) => {
                        const isExpanded = expandedEnquiryId === enquiry.id;
                        return (
                          <div 
                            key={enquiry.id} 
                            onClick={() => setExpandedEnquiryId(isExpanded ? null : enquiry.id)}
                            className="p-4 rounded-xl border border-border bg-white shadow-sm flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:border-brand-orange/30 transition-colors cursor-pointer"
                          >
                            <div className="flex-1 w-full">
                              <h4 className="font-bold text-ink text-sm sm:text-base line-clamp-1 mb-1">
                                {enquiry.property_title ? enquiry.property_title : 'General Enquiry'}
                              </h4>
                              <div className="flex items-center gap-3 text-xs text-muted">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5" />
                                  {new Date(enquiry.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                </span>
                                <span className="flex items-center gap-1">
                                  <MessageSquare className="w-3.5 h-3.5" />
                                  {enquiry.property_id ? 'Property Enquiry' : 'General Enquiry'}
                                </span>
                              </div>
                              {enquiry.message && (
                                <p className={cn(
                                  "text-sm text-body mt-3 bg-surface p-3 rounded-lg border border-border/50 transition-all",
                                  isExpanded ? "whitespace-pre-wrap" : "line-clamp-2"
                                )}>
                                  &quot;{enquiry.message}&quot;
                                </p>
                              )}
                              {!isExpanded && enquiry.message && (
                                <p className="text-[10px] text-brand-orange mt-2 font-semibold">Click to read full message</p>
                              )}
                            </div>
                            <div className="shrink-0 self-start mt-1">
                              {renderStatusPill(enquiry.status)}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </Card>
              )}

              {activeTab === 'saved_searches' && (
                <Card hoverEffect={false} className="p-6 sm:p-8">
                  <h2 className="text-lg font-bold text-ink mb-6 flex items-center gap-2">
                    <Search className="w-5 h-5 text-brand-orange" />
                    Saved Searches
                  </h2>
                  <div className="space-y-4">
                    {isBuyerDataLoading ? (
                      <Skeleton className="h-40 w-full rounded-xl" />
                    ) : savedSearches.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-12 px-4 bg-surface rounded-xl border border-dashed border-border text-center">
                        <Search className="w-12 h-12 text-muted mb-4" />
                        <h3 className="text-lg font-bold text-ink">No saved searches</h3>
                        <p className="text-body text-sm max-w-md mt-2 mb-6">Save your filter preferences to get notified when matching properties are listed.</p>
                        <Link href="/buy" prefetch className={cn(buttonVariants({ variant: 'primary' }))}>
                          Go to Search →
                        </Link>
                      </div>
                    ) : (
                      savedSearches.map((search) => {
                        const searchHref = getSavedSearchHref(search.filters);
                        const configuration = search.filters.config ?? search.filters.configuration;
                        const budget = search.filters.budgetRange ?? search.filters.maxPrice;

                        return (
                        <div 
                          key={search.id} 
                          className="p-4 rounded-xl border border-border bg-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-brand-orange/30 hover:shadow-md transition-all group"
                        >
                          <Link href={searchHref} prefetch className="flex-1">
                            <div className="flex items-center gap-2 mb-1 group-hover:text-brand-orange transition-colors">
                              <MapPin className="w-4 h-4 text-brand-orange" />
                              <h4 className="font-bold text-ink text-base">{String(search.filters.locality || 'Any Location')}</h4>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-body">
                              <span className="bg-surface px-2 py-0.5 rounded-md border border-border/50">{String(configuration || 'Any Config')}</span>
                              <span className="bg-surface px-2 py-0.5 rounded-md border border-border/50">{String(budget || 'Any Budget')}</span>
                            </div>
                          </Link>
                          <div 
                            className="shrink-0 flex items-center gap-3"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center gap-2 bg-surface px-3 py-2 rounded-lg border border-border">
                              <span className="text-xs font-semibold text-ink">Alerts</span>
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                  type="checkbox" 
                                  className="sr-only peer" 
                                  checked={Boolean(search.filters.notifyNewMatches)} 
                                  onChange={() => toggleSearchNotification(search)}
                                  disabled={isPending}
                                />
                                <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-orange"></div>
                              </label>
                            </div>
                            <button
                              onClick={() => handleDeleteSearch(search.id)}
                              disabled={isPending}
                              className="p-2 rounded-lg text-muted hover:text-error hover:bg-error/5 transition-colors"
                              title="Delete saved search"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        );
                      })
                    )}
                  </div>
                </Card>
              )}

              {activeTab === 'support' && (
                <UserHelpAndSupportTab
                  userName={profileName || userData?.name || 'User'}
                  userEmail={userData?.email || ''}
                  initialTickets={supportTickets}
                  onTicketCreated={(ticket) =>
                    setSupportTickets((prev) => [
                      ticket,
                      ...prev.filter((existing) => existing.id !== ticket.id),
                    ])
                  }
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating Compare Button */}
      {selectedProps.length >= 2 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 animate-in slide-in-from-bottom-10 fade-in duration-300">
          <Button 
            variant="gradient" 
            className="shadow-brand px-8 py-4 rounded-full text-base font-bold flex items-center gap-2"
            onClick={() => setShowCompareModal(true)}
          >
            <Scale className="w-5 h-5" />
            Compare {selectedProps.length} Properties
          </Button>
        </div>
      )}

      {/* Compare Modal */}
      {showCompareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-border flex items-center justify-between bg-surface">
              <h2 className="text-xl font-bold text-ink flex items-center gap-2">
                <Scale className="w-5 h-5 text-brand-orange" />
                Property Comparison
              </h2>
              <button 
                onClick={() => setShowCompareModal(false)}
                className="p-2 hover:bg-black/5 rounded-full text-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-4 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr>
                    <th className="p-3 border-b border-r border-border bg-surface w-1/4 font-semibold text-body">Features</th>
                    {comparedProperties.map(p => (
                      <th key={p.id} className="p-3 border-b border-border w-1/4 align-top">
                        <div className="font-bold text-brand-orange mb-1">{p.price_display}</div>
                        <div className="text-sm font-semibold text-ink line-clamp-2">{p.title}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-sm">
                  <tr>
                    <td className="p-3 border-b border-r border-border font-medium text-body bg-surface">Configuration</td>
                    {comparedProperties.map(p => <td key={p.id} className="p-3 border-b border-border font-semibold">{p.configuration}</td>)}
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-r border-border font-medium text-body bg-surface">Carpet Area</td>
                    {comparedProperties.map(p => <td key={p.id} className="p-3 border-b border-border">{p.carpet_area_sqft} sq ft</td>)}
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-r border-border font-medium text-body bg-surface">Locality</td>
                    {comparedProperties.map(p => <td key={p.id} className="p-3 border-b border-border">{p.locality_name}</td>)}
                  </tr>
                  <tr>
                    <td className="p-3 border-b border-r border-border font-medium text-body bg-surface">Possession</td>
                    {comparedProperties.map(p => <td key={p.id} className="p-3 border-b border-border capitalize">{p.possession_status.replace(/_/g, ' ')}</td>)}
                  </tr>
                  <tr>
                    <td className="p-3 border-r border-border font-medium text-body bg-surface align-top">Amenities</td>
                    {comparedProperties.map(p => (
                      <td key={p.id} className="p-3 align-top">
                        <ul className="list-disc list-inside space-y-1 text-xs text-body">
                          {p.amenities.slice(0, 5).map((amenity, i) => (
                            <li key={i} className="line-clamp-1" title={amenity}>{amenity}</li>
                          ))}
                          {p.amenities.length > 5 && <li className="text-muted">+ {p.amenities.length - 5} more</li>}
                        </ul>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            
            <div className="p-4 border-t border-border bg-surface flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowCompareModal(false)}>Close</Button>
              <Button variant="primary" onClick={() => setSelectedProps([])}>Clear Selection</Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default function UserProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-surface py-12 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <Skeleton className="h-44 w-full rounded-3xl" />
            <Skeleton className="h-96 w-full rounded-2xl" />
          </div>
        </div>
      }
    >
      <UserProfileContent />
    </Suspense>
  );
}
