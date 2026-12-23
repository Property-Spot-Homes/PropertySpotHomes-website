'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Menu, X, Bell, BellRing, User, LogOut, LayoutDashboard, Building2,
  MessageSquare, MapPin, FileText, Users, ChevronDown,
  Settings, HelpCircle, LifeBuoy, Globe, ExternalLink, FolderKanban,
  CheckCheck, RefreshCw, AlertTriangle
} from 'lucide-react';
import { cn } from '@/components/ui/Button';
import Logo from '@/components/ui/Logo';
import { createClient } from '@/utils/supabase/client';
import { useToast } from '@/components/ui/Toast';
import type {
  AdminAlertCategory,
  AdminAlertItem,
  AdminNotificationsResult,
} from '@/lib/api/admin-notifications';

const ADMIN_LINKS = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Properties', href: '/admin/properties', icon: Building2 },
  { name: 'Localities', href: '/admin/localities', icon: MapPin },
  { name: 'Projects', href: '/admin/projects', icon: FolderKanban },
  { name: 'Enquiries', href: '/admin/enquiries', icon: MessageSquare },
  { name: 'Pages', href: '/admin/pages', icon: FileText },
  { name: 'Users', href: '/admin/users', icon: Users },
  { name: 'Blog', href: '/admin/blog', icon: FileText },
];

interface AdminProfile {
  name: string;
  email: string;
  role: string;
  avatarUrl?: string;
}

const SEEN_ALERTS_STORAGE_KEY = 'ps_admin_seen_alerts_v1';

const CATEGORY_BADGE: Record<AdminAlertCategory, { label: string; className: string }> = {
  lead_overdue: { label: 'Overdue Lead', className: 'bg-error/10 text-error' },
  lead_new: { label: 'New Lead', className: 'bg-brand-orange/10 text-brand-orange' },
  support_ticket: { label: 'Support', className: 'bg-brand-purple/10 text-brand-purple' },
  draft_project: { label: 'Draft Project', className: 'bg-amber-100 text-amber-800' },
  draft_property: { label: 'Draft Listing', className: 'bg-amber-100 text-amber-800' },
  draft_blog: { label: 'Draft Blog', className: 'bg-slate-100 text-slate-700' },
};

function getAlertSeenKey(alert: AdminAlertItem): string {
  return `${alert.id}:${alert.category}`;
}

function readSeenAlertKeys(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(SEEN_ALERTS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v) => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function writeSeenAlertKeys(keys: Set<string>) {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = Array.from(keys).slice(-200);
    window.localStorage.setItem(SEEN_ALERTS_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));

  if (diffInSeconds < 60) return 'Just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function AdminNavbar() {
  const pathname = usePathname();
  const { toast } = useToast();

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const [isNotifOpen, setIsNotifOpen] = React.useState(false);
  const [isRefreshingNotifs, setIsRefreshingNotifs] = React.useState(false);
  const [desktopNotifPermission, setDesktopNotifPermission] = React.useState<NotificationPermission | 'unsupported'>('unsupported');
  const profileRef = React.useRef<HTMLDivElement>(null);
  const notifRef = React.useRef<HTMLDivElement>(null);
  const mobileNotifRef = React.useRef<HTMLDivElement>(null);
  const knownAlertKeysRef = React.useRef<Set<string> | null>(null);

  const [adminUser, setAdminUser] = React.useState<AdminProfile>({
    name: 'Admin',
    email: 'admin@propertyspothomes.com',
    role: 'Admin',
  });
  const [alerts, setAlerts] = React.useState<AdminAlertItem[]>([]);
  const [seenKeys, setSeenKeys] = React.useState<Set<string>>(() => new Set());

  const unreadAlerts = React.useMemo(
    () => alerts.filter((a) => a.unread && !seenKeys.has(getAlertSeenKey(a))),
    [alerts, seenKeys]
  );
  const unreadCount = unreadAlerts.length;
  const hasUrgentUnread = unreadAlerts.some((a) => a.severity === 'urgent');

  React.useEffect(() => {
    setSeenKeys(readSeenAlertKeys());
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setDesktopNotifPermission(Notification.permission);
    }
  }, []);

  // Close dropdowns when clicking outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
      const inDesktopNotif = notifRef.current?.contains(event.target as Node);
      const inMobileNotif = mobileNotifRef.current?.contains(event.target as Node);
      if (!inDesktopNotif && !inMobileNotif) {
        setIsNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const refreshNotifications = React.useCallback(
    async (announceNew = true) => {
      try {
        setIsRefreshingNotifs(true);
        const response = await fetch('/api/admin/notifications', { cache: 'no-store' });
        if (!response.ok) return;
        const res = (await response.json()) as AdminNotificationsResult;
        setAlerts(res.alerts ?? []);

        const nextKeys = new Set(res.alerts.filter((a) => a.unread).map(getAlertSeenKey));
        if (knownAlertKeysRef.current === null) {
          knownAlertKeysRef.current = nextKeys;
          return;
        }

        if (announceNew) {
          const newlyArrived = res.alerts.filter(
            (a) => a.unread && !knownAlertKeysRef.current!.has(getAlertSeenKey(a))
          );
          if (newlyArrived.length > 0) {
            const first = newlyArrived[0];
            toast({
              title:
                newlyArrived.length === 1
                  ? first.title
                  : `${newlyArrived.length} new admin alerts`,
              description:
                newlyArrived.length === 1
                  ? first.description
                  : `${first.title} (+${newlyArrived.length - 1} more)`,
              type: first.severity === 'urgent' ? 'warning' : 'info',
            });

            if (
              typeof window !== 'undefined' &&
              'Notification' in window &&
              Notification.permission === 'granted'
            ) {
              try {
                new Notification(first.title, { body: first.description });
              } catch {
                // Ignore browser notification errors
              }
            }
          }
        }
        knownAlertKeysRef.current = nextKeys;
      } catch {
        // Keep existing alerts on transient network errors
      } finally {
        setIsRefreshingNotifs(false);
      }
    },
    [toast]
  );

  // Fetch admin profile on mount
  React.useEffect(() => {
    let isMounted = true;
    const fetchAdminProfile = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (user && isMounted) {
        const rawName =
          (user.user_metadata?.full_name as string) ||
          (user.user_metadata?.name as string) ||
          user.email?.split('@')[0] ||
          'Admin';
        const formattedName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
        const email = user.email || '';

        let roleDisplay = 'Admin';
        const { data: adminData } = await supabase
          .from('admin_users')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();

        if (adminData?.role) {
          roleDisplay = adminData.role === 'owner' ? 'Owner' : 'Editor';
        }

        setAdminUser({
          name: formattedName,
          email,
          role: roleDisplay,
          avatarUrl: (user.user_metadata?.avatar_url as string) || '',
        });
      }
    };

    fetchAdminProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  // Refresh notifications on route change, window focus, 30s polling, and live DB events
  React.useEffect(() => {
    void refreshNotifications(true);
  }, [pathname, refreshNotifications]);

  React.useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshNotifications(true);
      }
    }, 30_000);

    const handleFocus = () => {
      void refreshNotifications(true);
    };
    window.addEventListener('focus', handleFocus);

    const supabase = createClient();
    const channel = supabase
      .channel('admin-navbar-alerts')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'enquiries' },
        () => { void refreshNotifications(true); }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'support_tickets' },
        () => { void refreshNotifications(true); }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      void supabase.removeChannel(channel);
    };
  }, [refreshNotifications]);

  const markAlertRead = (alert: AdminAlertItem) => {
    const key = getAlertSeenKey(alert);
    setSeenKeys((prev) => {
      const next = new Set(prev);
      next.add(key);
      writeSeenAlertKeys(next);
      return next;
    });
    setIsNotifOpen(false);
  };

  const markAllRead = () => {
    setSeenKeys((prev) => {
      const next = new Set(prev);
      for (const a of alerts) {
        if (a.unread) next.add(getAlertSeenKey(a));
      }
      writeSeenAlertKeys(next);
      return next;
    });
  };

  const requestDesktopAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setDesktopNotifPermission(perm);
      if (perm === 'granted') {
        toast({
          title: 'Desktop alerts enabled',
          description: 'You will get browser notifications for new leads & tickets.',
          type: 'success',
        });
      }
    } catch {
      // Ignore permission errors
    }
  };

  // Close mobile drawer on route change
  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  const renderNotificationsDropdown = () => (
    <div className="absolute right-0 top-full mt-4 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-border overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
      <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2 bg-surface">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="font-bold text-ink text-sm">Admin Alerts</h3>
          {unreadCount > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-error/10 text-error">
              {unreadCount} active
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void refreshNotifications(false)}
            className="p-1 text-muted hover:text-ink rounded-md hover:bg-white transition-colors"
            title="Refresh alerts"
            aria-label="Refresh alerts"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isRefreshingNotifs && 'animate-spin')} />
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 text-[11px] text-brand-orange font-semibold hover:underline"
              title="Mark all as read"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark read
            </button>
          )}
        </div>
      </div>

      {desktopNotifPermission === 'default' && (
        <div className="px-4 py-2 bg-brand-purple/5 border-b border-border flex items-center justify-between gap-2">
          <span className="text-[11px] text-body">Get instant browser alerts for new leads</span>
          <button
            type="button"
            onClick={() => void requestDesktopAlerts()}
            className="text-[11px] font-semibold text-brand-purple hover:underline shrink-0"
          >
            Enable
          </button>
        </div>
      )}

      <div className="max-h-80 overflow-y-auto divide-y divide-border/40">
        {alerts.length === 0 ? (
          <div className="py-8 px-4 text-center">
            <MessageSquare className="w-6 h-6 text-muted/40 mx-auto mb-1.5" />
            <p className="text-xs font-semibold text-ink">All caught up</p>
            <p className="text-[10px] text-muted mt-0.5">
              New leads, support tickets, and unpublished drafts will alert here
            </p>
          </div>
        ) : (
          alerts.map((alert) => {
            const isUnread = alert.unread && !seenKeys.has(getAlertSeenKey(alert));
            const badge = CATEGORY_BADGE[alert.category];
            return (
              <Link
                key={alert.id}
                href={alert.href}
                onClick={() => markAlertRead(alert)}
                className={cn(
                  'block px-4 py-3 hover:bg-surface/60 transition-colors',
                  isUnread && alert.severity === 'urgent'
                    ? 'bg-error/5'
                    : isUnread
                    ? 'bg-brand-orange/5'
                    : ''
                )}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={cn(
                      'w-2 h-2 mt-1.5 rounded-full shrink-0',
                      !isUnread
                        ? 'bg-border'
                        : alert.severity === 'urgent'
                        ? 'bg-error'
                        : alert.severity === 'warning'
                        ? 'bg-brand-orange'
                        : 'bg-brand-purple'
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full',
                          badge.className
                        )}
                      >
                        {alert.severity === 'urgent' && <AlertTriangle className="w-2.5 h-2.5" />}
                        {badge.label}
                      </span>
                      <span className="text-[10px] text-muted shrink-0">
                        {formatRelativeTime(alert.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-ink leading-snug font-semibold truncate">
                      {alert.title}
                    </p>
                    <p className="text-[11px] text-muted truncate mt-0.5">
                      {alert.description}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>

      <div className="px-4 py-2.5 bg-surface border-t border-border flex items-center justify-between text-xs">
        <Link
          href="/admin/enquiries"
          onClick={() => setIsNotifOpen(false)}
          className="text-brand-orange font-semibold hover:underline"
        >
          Enquiries &rarr;
        </Link>
        <Link
          href="/admin/support"
          onClick={() => setIsNotifOpen(false)}
          className="text-brand-purple font-semibold hover:underline"
        >
          Support Tickets &rarr;
        </Link>
      </div>
    </div>
  );

  return (
    <header className="sticky top-4 z-50 w-full px-3 sm:px-6 lg:px-8 max-w-[90rem] mx-auto transition-all mb-8">
      {/* Floating Dynamic Island Container */}
      <div className="relative rounded-full border border-border/80 bg-white/95 backdrop-blur-xl shadow-lg hover:shadow-xl transition-all duration-300 px-4 sm:px-6 py-2.5 flex items-center justify-between">
        
        {/* Brand Logo */}
        <Link href="/admin/dashboard" className="flex items-center gap-3 group shrink-0 py-0.5">
          <Logo className="h-8 w-auto hover:scale-105 transition-transform duration-300 origin-left" />
        </Link>

        {/* Desktop Navigation Links (Pill layout) */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5 bg-surface/80 px-2 py-1.5 rounded-full border border-border/50">
          {ADMIN_LINKS.map((link) => {
            const isActive = pathname.startsWith(link.href) || (link.href === '/admin/pages' && pathname.startsWith('/admin/insights')) || (link.href === '/admin/projects' && pathname.startsWith('/admin/developers'));
            return (
              <Link
                key={link.name}
                href={link.href}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 text-xs xl:text-sm font-semibold transition-all rounded-full hover:text-brand-orange hover:bg-brand-orange/10',
                  isActive
                    ? 'text-white bg-gradient-brand shadow-sm font-bold'
                    : 'text-body'
                )}
              >
                <link.icon className="w-3.5 h-3.5" />
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Desktop CTA & Profile Actions */}
        <div className="hidden lg:flex items-center gap-2">
          
          {/* Notifications Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => { setIsNotifOpen(!isNotifOpen); setIsProfileOpen(false); }}
              className={cn(
                'p-2 rounded-full relative transition-colors',
                unreadCount > 0
                  ? 'text-ink bg-brand-orange/10 hover:bg-brand-orange/15'
                  : 'text-muted hover:text-ink hover:bg-surface'
              )}
              aria-label={`View notifications (${unreadCount} active)`}
            >
              {hasUrgentUnread ? (
                <BellRing className="w-5 h-5 text-error" />
              ) : (
                <Bell className="w-5 h-5" />
              )}
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-error text-white text-[10px] font-bold leading-none border-2 border-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {isNotifOpen && renderNotificationsDropdown()}
          </div>

          {/* Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => { setIsProfileOpen(!isProfileOpen); setIsNotifOpen(false); }}
              className="flex items-center gap-2 px-2 py-1.5 rounded-full hover:bg-surface transition-colors border border-transparent hover:border-border"
            >
              <div className="h-8 w-8 rounded-full bg-gradient-brand flex items-center justify-center text-white shrink-0 shadow-sm overflow-hidden">
                {adminUser.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={adminUser.avatarUrl} alt={adminUser.name} className="h-full w-full object-cover" />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </div>
              <div className="hidden xl:block text-left mr-1">
                <p className="text-xs font-bold text-ink leading-tight">{adminUser.name}</p>
                <p className="text-[10px] text-brand-purple font-bold leading-tight uppercase tracking-wider">{adminUser.role}</p>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 text-muted hidden xl:block transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 top-full mt-4 w-64 bg-white rounded-xl shadow-2xl border border-border overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-4 py-4 bg-surface/50 border-b border-border">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-gradient-brand flex items-center justify-center text-white shrink-0 shadow-sm overflow-hidden">
                      {adminUser.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={adminUser.avatarUrl} alt={adminUser.name} className="h-full w-full object-cover" />
                      ) : (
                        <User className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink truncate">{adminUser.name}</p>
                      <p className="text-[11px] text-body truncate">{adminUser.email}</p>
                    </div>
                  </div>
                </div>

                <div className="py-2">
                  <p className="px-4 py-1.5 text-[10px] font-bold text-muted uppercase tracking-wider">Account</p>
                  <Link href="/admin/profile" className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors" onClick={() => setIsProfileOpen(false)}>
                    <User className="w-4 h-4 text-muted" /> My Profile
                  </Link>
                  <Link href="/admin/site-settings" className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors" onClick={() => setIsProfileOpen(false)}>
                    <Settings className="w-4 h-4 text-muted" /> Settings
                  </Link>
                </div>

                <div className="border-t border-border py-2">
                  <p className="px-4 py-1.5 text-[10px] font-bold text-muted uppercase tracking-wider">Admin Operations</p>
                  <Link href="/admin/support" className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors" onClick={() => setIsProfileOpen(false)}>
                    <LifeBuoy className="w-4 h-4 text-muted" /> Support Tickets
                  </Link>
                  <Link href="/admin/help" className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors" onClick={() => setIsProfileOpen(false)}>
                    <HelpCircle className="w-4 h-4 text-muted" /> Admin Guide
                  </Link>
                  <a href="/" target="_blank" className="flex items-center justify-between px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors">
                    <div className="flex items-center gap-3"><Globe className="w-4 h-4 text-muted" /> View Live Site</div>
                    <ExternalLink className="w-3 h-3 text-muted" />
                  </a>
                </div>

                <div className="border-t border-border py-2">
                  <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2.5 text-sm text-error hover:bg-error/5 transition-colors w-full text-left font-medium">
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Bell + Hamburger Button */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <div className="relative" ref={mobileNotifRef}>
            <button
              type="button"
              onClick={() => { setIsNotifOpen(!isNotifOpen); setMobileMenuOpen(false); }}
              className={cn(
                'p-2 rounded-full relative transition-colors',
                unreadCount > 0 ? 'text-ink bg-brand-orange/10' : 'text-ink hover:bg-surface'
              )}
              aria-label={`View notifications (${unreadCount} active)`}
            >
              {hasUrgentUnread ? (
                <BellRing className="w-5 h-5 text-error" />
              ) : (
                <Bell className="w-5 h-5" />
              )}
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-error text-white text-[10px] font-bold leading-none border-2 border-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {isNotifOpen && renderNotificationsDropdown()}
          </div>

          <button
            onClick={() => { setMobileMenuOpen(!mobileMenuOpen); setIsNotifOpen(false); }}
            className="p-1.5 ml-1 text-ink hover:bg-surface rounded-full"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-x-4 top-24 z-50 rounded-2xl border border-border bg-white/98 shadow-2xl backdrop-blur-xl lg:hidden flex flex-col p-6 animate-in fade-in slide-in-from-top-4 duration-200 max-h-[85vh] overflow-y-auto">
          
          {/* Mobile Admin Profile Banner */}
          <div className="flex items-center gap-3 p-3 bg-surface/80 rounded-xl border border-border mb-4">
            <div className="h-10 w-10 rounded-full bg-gradient-brand flex items-center justify-center text-white shrink-0 shadow-sm">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink truncate">{adminUser.name}</p>
              <p className="text-[10px] text-brand-purple font-bold uppercase tracking-wider truncate">{adminUser.role} • {adminUser.email}</p>
            </div>
          </div>

          <div className="flex flex-col gap-2 mb-6">
            <p className="px-2 py-1 text-xs font-bold text-muted uppercase tracking-wider">Menu</p>
            {ADMIN_LINKS.map((link) => {
              const isActive = pathname.startsWith(link.href) || (link.href === '/admin/pages' && pathname.startsWith('/admin/insights')) || (link.href === '/admin/projects' && pathname.startsWith('/admin/developers'));
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 text-base font-semibold rounded-xl transition-colors',
                    isActive ? 'bg-gradient-brand text-white shadow-md' : 'text-ink hover:bg-surface'
                  )}
                >
                  <link.icon className="w-5 h-5" />
                  {link.name}
                </Link>
              );
            })}
          </div>

          <div className="border-t border-border pt-6 flex flex-col gap-2">
            <p className="px-2 py-1 text-xs font-bold text-muted uppercase tracking-wider">Account & Settings</p>
            <Link href="/admin/profile" className="flex items-center gap-3 px-4 py-3 text-base font-semibold text-ink rounded-xl hover:bg-surface transition-colors" onClick={() => setMobileMenuOpen(false)}>
              <User className="w-5 h-5 text-muted" /> My Profile
            </Link>
            <Link href="/admin/site-settings" className="flex items-center gap-3 px-4 py-3 text-base font-semibold text-ink rounded-xl hover:bg-surface transition-colors" onClick={() => setMobileMenuOpen(false)}>
              <Settings className="w-5 h-5 text-muted" /> Settings
            </Link>
            <Link href="/admin/support" className="flex items-center gap-3 px-4 py-3 text-base font-semibold text-ink rounded-xl hover:bg-surface transition-colors" onClick={() => setMobileMenuOpen(false)}>
              <LifeBuoy className="w-5 h-5 text-muted" /> Support Tickets
            </Link>
            <Link href="/admin/help" className="flex items-center gap-3 px-4 py-3 text-base font-semibold text-ink rounded-xl hover:bg-surface transition-colors" onClick={() => setMobileMenuOpen(false)}>
              <HelpCircle className="w-5 h-5 text-muted" /> Admin Guide
            </Link>
            <a href="/" target="_blank" className="flex items-center justify-between px-4 py-3 text-base font-semibold text-ink rounded-xl hover:bg-surface transition-colors">
              <div className="flex items-center gap-3"><Globe className="w-5 h-5 text-muted" /> Live Site</div>
              <ExternalLink className="w-4 h-4 text-muted" />
            </a>
            
            <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 text-base font-semibold text-error bg-error/5 rounded-xl hover:bg-error/10 transition-colors mt-2 text-left">
              <LogOut className="w-5 h-5" /> Logout
            </button>
          </div>

        </div>
      )}
    </header>
  );
}
