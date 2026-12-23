'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Button, buttonVariants, cn } from '@/components/ui/Button';
import { Menu, X, Phone, User, LogOut, ChevronDown, Settings, Heart, MessageSquare, Search, HelpCircle, LifeBuoy, LayoutDashboard } from 'lucide-react';
import Logo from '@/components/ui/Logo';
import { createClient } from '@/utils/supabase/client';
import { getGlobalSettings } from '@/lib/api/global-settings';

const NAV_LINKS = [
  { name: 'Home', href: '/' },
  { name: 'Buy', href: '/buy' },
  { name: 'Rent', href: '/rent' },
  { name: 'Localities', href: '/localities' },
  { name: 'Blog', href: '/blog' },
  { name: 'About', href: '/about' },
  { name: 'Careers', href: '/careers' },
  { name: 'Contact', href: '/contact' },
];

export function Navbar({ initialPhone }: { initialPhone?: string } = {}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [userRole, setUserRole] = React.useState<string | null>(null);
  const [userProfile, setUserProfile] = React.useState<{
    name: string;
    email: string;
    avatarUrl?: string;
  }>({
    name: 'User',
    email: '',
  });
  const [phone, setPhone] = React.useState(initialPhone || '+91 7219765947');
  const profileRef = React.useRef<HTMLDivElement>(null);

  const router = useRouter();

  // Close menus on route change
  React.useEffect(() => {
    setMobileMenuOpen(false);
    setIsProfileOpen(false);
  }, [pathname]);

  // Close profile dropdown on outside click
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  React.useEffect(() => {
    if (initialPhone) setPhone(initialPhone);
  }, [initialPhone]);

  React.useEffect(() => {
    let subscription: any = null;
    let isMounted = true;

    if (initialPhone === undefined) {
      getGlobalSettings()
        .then((settings) => {
          if (isMounted && settings.contact_phone) setPhone(settings.contact_phone);
        })
        .catch(() => { });
    }

    const fetchSession = async () => {
      const supabase = createClient();

      const syncAuthUser = async (user: { id: string; email?: string; user_metadata?: Record<string, any> } | null) => {
        if (!isMounted) return;
        if (!user) {
          setIsLoggedIn(false);
          setUserRole(null);
          setUserProfile({ name: 'User', email: '' });
          return;
        }

        const rawName =
          (user.user_metadata?.full_name as string) ||
          (user.user_metadata?.name as string) ||
          user.email?.split('@')[0] ||
          'User';
        const formattedName = rawName.charAt(0).toUpperCase() + rawName.slice(1);
        setIsLoggedIn(true);
        setUserProfile({
          name: formattedName,
          email: user.email || '',
          avatarUrl: (user.user_metadata?.avatar_url as string) || '',
        });

        const { data: adminData, error: adminErr } = await supabase
          .from('admin_users')
          .select('role')
          .eq('id', user.id)
          .maybeSingle();
        const isVerifiedAdmin =
          !adminErr &&
          Boolean(adminData?.role && ['owner', 'editor', 'admin'].includes(String(adminData.role).toLowerCase()));
        if (isMounted) setUserRole(isVerifiedAdmin ? 'admin' : 'user');
      };

      const { data: sessionData } = await supabase.auth.getSession();
      const sessionUser = sessionData.session?.user ?? null;
      if (sessionUser && isMounted) {
        const { data } = await supabase.auth.getUser();
        await syncAuthUser(data.user ?? null);
      } else {
        await syncAuthUser(null);
      }

      const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
        await syncAuthUser(session?.user ?? null);
      });
      subscription = authListener.subscription;
    };
    fetchSession();

    return () => {
      isMounted = false;
      if (subscription) subscription.unsubscribe();
    };
  }, [initialPhone]);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setIsLoggedIn(false);
    setIsProfileOpen(false);
    setMobileMenuOpen(false);
    setUserRole(null);
    router.refresh();
  };

  return (
    <header className="sticky top-0 lg:top-4 z-50 w-full max-w-7xl mx-auto px-0 lg:px-8 transition-all mb-0 lg:mb-6 overflow-x-clip">
      {/* Flush Mobile Header Bar / Desktop Floating Pill Container */}
      <div className="relative w-full max-w-full rounded-none lg:rounded-full border-b lg:border border-border/80 bg-white/95 backdrop-blur-xl shadow-sm lg:shadow-lg hover:shadow-xl transition-all duration-300 px-4 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between gap-2 overflow-hidden lg:overflow-visible">
        {/* Brand Logo - Scaled cleanly across narrow mobile viewports */}
        <Link href="/" className="flex items-center shrink-0 min-w-0 max-w-[calc(100%-3.5rem)] sm:max-w-none group py-0.5">
          <Logo className="h-5 min-[380px]:h-6 sm:h-7 lg:h-7 xl:h-8 w-auto max-w-full hover:scale-105 transition-transform duration-300 origin-left" />
        </Link>

        {/* Desktop Navigation Links (Pill layout) */}
        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 bg-surface/80 px-2 xl:px-3 py-1.5 rounded-full border border-border/50 shrink-0">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.href === '/'
                ? pathname === '/'
                : pathname.startsWith(link.href);

            return (
              <Link
                key={link.name}
                href={link.href}
                className={cn(
                  'px-2.5 xl:px-3 py-1.5 text-xs xl:text-sm font-semibold whitespace-nowrap transition-all rounded-full hover:text-brand-orange hover:bg-brand-orange/10',
                  isActive
                    ? 'text-white bg-gradient-brand shadow-sm font-bold'
                    : 'text-body'
                )}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Desktop CTA Action Buttons */}
        <div className="hidden lg:flex items-center gap-2 xl:gap-3 shrink-0">
          {isLoggedIn ? (
            <>
              {userRole === 'admin' && (
                <Link
                  href="/admin/dashboard"
                  aria-label="Admin Dashboard"
                  title="Admin Dashboard"
                  className="group/admin relative inline-flex items-center justify-center w-9 h-9 shrink-0 rounded-full border border-brand-orange/70 bg-brand-orange/5 text-brand-orange hover:bg-brand-orange hover:text-white transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute top-full right-0 mt-2.5 px-2.5 py-1 rounded-lg bg-ink text-white text-[11px] font-semibold whitespace-nowrap shadow-lg opacity-0 translate-y-1 group-hover/admin:opacity-100 group-hover/admin:translate-y-0 group-focus-visible/admin:opacity-100 group-focus-visible/admin:translate-y-0 transition-all duration-150 z-50"
                  >
                    Admin Dashboard
                  </span>
                </Link>
              )}

              {/* User Profile Dropdown (matches Admin Navbar styling) */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setIsProfileOpen((prev) => !prev)}
                  className="flex items-center gap-2 px-2 py-1 rounded-full hover:bg-surface transition-colors border border-transparent hover:border-border"
                  aria-label="Open account menu"
                  aria-expanded={isProfileOpen}
                >
                  <div className="h-8 w-8 rounded-full bg-gradient-brand flex items-center justify-center text-white shrink-0 shadow-sm overflow-hidden">
                    {userProfile.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={userProfile.avatarUrl} alt={userProfile.name} className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-4 w-4" />
                    )}
                  </div>
                  <div className="hidden xl:block text-left mr-0.5">
                    <p className="text-xs font-bold text-ink leading-tight max-w-[110px] truncate">{userProfile.name}</p>
                    <p className="text-[10px] text-brand-purple font-bold leading-tight uppercase tracking-wider">
                      {userRole === 'admin' ? 'Admin' : 'Member'}
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-muted transition-transform ${isProfileOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {isProfileOpen && (
                  <div className="absolute right-0 top-full mt-4 w-64 bg-white rounded-xl shadow-2xl border border-border overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="px-4 py-4 bg-surface/50 border-b border-border">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-gradient-brand flex items-center justify-center text-white shrink-0 shadow-sm overflow-hidden">
                          {userProfile.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={userProfile.avatarUrl} alt={userProfile.name} className="h-full w-full object-cover" />
                          ) : (
                            <User className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-ink truncate">{userProfile.name}</p>
                          <p className="text-[11px] text-body truncate">{userProfile.email}</p>
                        </div>
                      </div>
                    </div>

                    <div className="py-2">
                      <p className="px-4 py-1.5 text-[10px] font-bold text-muted uppercase tracking-wider">Account</p>
                      <Link
                        href="/profile"
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors"
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <Settings className="w-4 h-4 text-muted" /> My Profile
                      </Link>
                      {userRole !== 'admin' && (
                        <>
                          <Link
                            href="/profile?tab=saved_properties"
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors"
                            onClick={() => setIsProfileOpen(false)}
                          >
                            <Heart className="w-4 h-4 text-muted" /> Saved Properties
                          </Link>
                          <Link
                            href="/profile?tab=enquiries"
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors"
                            onClick={() => setIsProfileOpen(false)}
                          >
                            <MessageSquare className="w-4 h-4 text-muted" /> My Enquiries
                          </Link>
                          <Link
                            href="/profile?tab=saved_searches"
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors"
                            onClick={() => setIsProfileOpen(false)}
                          >
                            <Search className="w-4 h-4 text-muted" /> Saved Searches
                          </Link>
                        </>
                      )}
                      {userRole === 'admin' && (
                        <Link
                          href="/admin/dashboard"
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors"
                          onClick={() => setIsProfileOpen(false)}
                        >
                          <LayoutDashboard className="w-4 h-4 text-muted" /> Admin Dashboard
                        </Link>
                      )}
                    </div>

                    <div className="border-t border-border py-2">
                      <p className="px-4 py-1.5 text-[10px] font-bold text-muted uppercase tracking-wider">Resources</p>
                      <Link
                        href="/help"
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors"
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <HelpCircle className="w-4 h-4 text-muted" /> Help Center
                      </Link>
                      <Link
                        href={userRole === 'admin' ? '/admin/support' : '/profile?tab=support'}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-ink hover:bg-surface transition-colors"
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <LifeBuoy className="w-4 h-4 text-muted" /> Contact Support
                      </Link>
                    </div>

                    <div className="border-t border-border py-2">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-error hover:bg-error/5 transition-colors w-full text-left font-medium"
                      >
                        <LogOut className="w-4 h-4" /> Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Button
              type="button"
              onClick={() => router.push('?auth=login', { scroll: false })}
              variant="gradient"
              size="sm"
              className="rounded-full text-xs px-4"
            >
              <User className="mr-1.5 h-3.5 w-3.5" />
              Login / Register
            </Button>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex items-center shrink-0 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-ink hover:bg-surface rounded-full shrink-0"
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-x-3 sm:inset-x-4 top-[62px] sm:top-[68px] z-50 rounded-2xl border border-border bg-white/98 shadow-2xl backdrop-blur-xl lg:hidden flex flex-col p-5 sm:p-6 animate-in fade-in slide-in-from-top-4 duration-200 max-h-[80vh] overflow-y-auto">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(link.href);

              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={cn(
                    'px-4 py-3 text-base font-semibold rounded-xl transition-colors',
                    isActive
                      ? 'bg-gradient-brand text-white'
                      : 'text-ink hover:bg-surface'
                  )}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>

          <div className="mt-6 pt-6 border-t border-border flex flex-col gap-3">
            {isLoggedIn ? (
              <>
                <div className="flex items-center gap-3 p-3 bg-surface/80 rounded-xl border border-border mb-1">
                  <div className="h-10 w-10 rounded-full bg-gradient-brand flex items-center justify-center text-white shrink-0 shadow-sm overflow-hidden">
                    {userProfile.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={userProfile.avatarUrl} alt={userProfile.name} className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink truncate">{userProfile.name}</p>
                    <p className="text-[11px] text-body truncate">{userProfile.email}</p>
                  </div>
                </div>
                <Link
                  href="/profile"
                  className={cn(
                    buttonVariants({ variant: 'gradient' }),
                    'w-full justify-center rounded-full'
                  )}
                >
                  <User className="mr-2 h-4 w-4" />
                  My Profile
                </Link>
                <Link
                  href="/help"
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'w-full justify-center rounded-full'
                  )}
                >
                  <HelpCircle className="mr-2 h-4 w-4" />
                  Help Center
                </Link>
                <Link
                  href={userRole === 'admin' ? '/admin/support' : '/profile?tab=support'}
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'w-full justify-center rounded-full'
                  )}
                >
                  <LifeBuoy className="mr-2 h-4 w-4" />
                  Contact Support
                </Link>
                {userRole === 'admin' && (
                  <Link
                    href="/admin/dashboard"
                    className={cn(
                      buttonVariants({ variant: 'outline' }),
                      'w-full justify-center rounded-full border-brand-orange text-brand-orange'
                    )}
                  >
                    Admin Dashboard
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-red-500 hover:bg-red-500/10 hover:shadow-[0_0_12px_rgba(239,68,68,0.35)] transition-all duration-300 text-sm font-semibold"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <Button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  router.push('?auth=login', { scroll: false });
                }}
                variant="gradient"
                className="w-full justify-center rounded-full"
              >
                <User className="mr-2 h-4 w-4" />
                Login / Register
              </Button>
            )}
            <a
              href={`tel:${phone.replace(/\s+/g, '')}`}
              className={cn(
                buttonVariants({ variant: 'secondary' }),
                'w-full justify-center rounded-full'
              )}
            >
              <Phone className="mr-2 h-4 w-4" />
              Call {phone}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
