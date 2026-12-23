'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Mail, Lock, User, Phone, LogIn, UserPlus, X, RefreshCw, ShieldCheck, LayoutDashboard, ArrowRight, Shield, Eye, EyeOff } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { createClient } from '@/utils/supabase/client';
import { getSafeInternalRedirect } from '@/lib/utils/auth-redirect';
import { normalizeRegistrationPhone } from '@/lib/utils/phone';

export function AuthModal() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { toast } = useToast();

  const authView = searchParams.get('auth'); // 'login', 'register', 'otp'
  const redirectPath = searchParams.get('redirect');
  const [showAdminChoice, setShowAdminChoice] = useState(false);
  const [adminInfo, setAdminInfo] = useState<{ email: string; role: string; name: string } | null>(null);

  const isOpen = !!authView || showAdminChoice;

  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    intent: '' as '' | 'buy' | 'rent' | 'invest',
    otp: '',
  });

  // Resend OTP Cooldown
  const [cooldown, setCooldown] = useState(0);

  // Restore email from sessionStorage if user refreshes on OTP step
  useEffect(() => {
    if (authView === 'otp') {
      const savedEmail = sessionStorage.getItem('unverified_email');
      if (savedEmail && !formData.email) {
        setFormData(prev => ({ ...prev, email: savedEmail }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authView]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setShowAdminChoice(false);
        const params = new URLSearchParams(searchParams.toString());
        params.delete('auth');
        params.delete('redirect');
        const nextQuery = params.toString();
        router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pathname, router, searchParams]);

  // Handle URL error notifications (unauthorized admin or expired verification link)
  useEffect(() => {
    const errorParam = searchParams.get('error');
    if (errorParam === 'unauthorized_admin' || errorParam === 'verification_failed') {
      toast({
        title: errorParam === 'verification_failed' ? 'Verification Link Expired' : 'Access Restricted',
        description:
          errorParam === 'verification_failed'
            ? 'Your verification link is invalid or has expired. Please sign in or request a new code.'
            : 'You do not have administrative privileges to access that section.',
        type: 'error',
      });
      const params = new URLSearchParams(searchParams.toString());
      params.delete('error');
      const newQuery = params.toString();
      router.replace(newQuery ? `${pathname}?${newQuery}` : pathname, { scroll: false });
    }
  }, [searchParams, pathname, router, toast]);

  // Resend cooldown timer
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleClose = () => {
    setShowAdminChoice(false);
    const params = new URLSearchParams(searchParams.toString());
    params.delete('auth');
    params.delete('redirect');
    const nextQuery = params.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
  };

  const switchView = (view: 'login' | 'register' | 'otp') => {
    setShowAdminChoice(false);
    const params = new URLSearchParams(searchParams.toString());
    params.set('auth', view);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handleSuccess = () => {
    sessionStorage.removeItem('unverified_email');
    const safeRedirect = getSafeInternalRedirect(redirectPath);
    if (safeRedirect) {
      setShowAdminChoice(false);
      router.push(safeRedirect);
      return;
    }

    handleClose();
    router.refresh();
  };

  const checkAdminAndShowChoice = async (user: any) => {
    try {
      const supabase = createClient();
      const { data: adminRecord } = await supabase
        .from('admin_users')
        .select('id, role')
        .eq('id', user.id)
        .maybeSingle();

      if (adminRecord) {
        setAdminInfo({
          email: user.email || '',
          role: adminRecord.role || 'admin',
          name: user.user_metadata?.full_name || 'Administrator',
        });
        setShowAdminChoice(true);
        // Clean URL auth param so the modal presents destination choice smoothly
        const params = new URLSearchParams(searchParams.toString());
        params.delete('auth');
        const newQuery = params.toString();
        router.replace(newQuery ? `${pathname}?${newQuery}` : pathname, { scroll: false });
        return true;
      }
    } catch (err) {
      console.error('Error verifying admin status:', err);
    }
    return false;
  };

  const handleAdminChoice = (destination: 'admin' | 'buyer' | 'dismiss') => {
    sessionStorage.removeItem('unverified_email');
    setShowAdminChoice(false);

    if (destination === 'dismiss') {
      handleClose();
      router.refresh();
      return;
    }

    const safeRedirect = getSafeInternalRedirect(redirectPath);
    const redirectPathname = safeRedirect
      ? new URL(safeRedirect, window.location.origin).pathname
      : '';
    const isAdminRedirect = redirectPathname === '/admin' || redirectPathname.startsWith('/admin/');

    if (destination === 'admin') {
      const target = safeRedirect && isAdminRedirect ? safeRedirect : '/admin/dashboard';
      router.push(target);
    } else if (destination === 'buyer') {
      const target = safeRedirect && !isAdminRedirect ? safeRedirect : '/profile';
      router.push(target);
    }
  };

  const doLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const supabase = createClient();

    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: formData.email,
      password: formData.password,
    });

    setIsLoading(false);

    if (error) {
      if (error.message.includes('Email not confirmed')) {
        // Automatically slide to OTP screen and prompt resend
        sessionStorage.setItem('unverified_email', formData.email);
        switchView('otp');
        toast({ title: 'Verification Required', description: 'Please verify your email to log in.', type: 'info' });
      } else {
        toast({ title: 'Login Failed', description: 'Invalid email or password.', type: 'error' });
      }
      return;
    }

    toast({ title: 'Welcome back!', description: 'You have successfully signed in.', type: 'success' });

    if (authData?.user) {
      const isAdmin = await checkAdminAndShowChoice(authData.user);
      if (isAdmin) {
        return;
      }
    }

    handleSuccess();
  };

  const handleForgotPassword = async () => {
    if (!formData.email.trim()) {
      toast({
        title: 'Email Required',
        description: 'Please enter your email address in the field above to request a password reset link.',
        type: 'info',
      });
      return;
    }
    setIsLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.resetPasswordForEmail(formData.email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
    } catch {
      // Suppress provider errors to prevent account enumeration
    } finally {
      setIsLoading(false);
    }

    toast({
      title: 'Check Your Inbox',
      description: 'If an account exists for that email address, a password reset link has been sent.',
      type: 'success',
    });
  };

  const buildSignupRedirectUrl = () => {
    const safeNext = getSafeInternalRedirect(redirectPath, window.location.origin);
    const callbackUrl = new URL('/auth/callback', window.location.origin);
    if (safeNext) {
      callbackUrl.searchParams.set('next', safeNext);
    }
    return callbackUrl.toString();
  };

  const doRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    const phoneResult = normalizeRegistrationPhone(formData.phone);
    if (!phoneResult.valid) {
      toast({
        title: 'Valid Phone Required',
        description: phoneResult.error || 'Please enter a valid 10-digit mobile number.',
        type: 'error',
      });
      return;
    }

    setIsLoading(true);
    const supabase = createClient();

    const userMetadata: Record<string, any> = {
      full_name: formData.name.trim(),
      phone: phoneResult.normalized,
    };
    if (formData.intent) {
      userMetadata.property_preferences = {
        intent: formData.intent,
        property_type: null,
        min_budget: null,
        max_budget: null,
      };
    }

    const { error } = await supabase.auth.signUp({
      email: formData.email.trim(),
      password: formData.password,
      options: {
        data: userMetadata,
        emailRedirectTo: buildSignupRedirectUrl(),
      },
    });

    setIsLoading(false);

    if (error) {
      console.error("Supabase SignUp Error:", error);
      // Keep it generic to prevent user enumeration
      toast({
        title: 'Registration Note',
        description: 'If this email isn\'t already registered, check your inbox for a verification code or link.',
        type: 'info'
      });
      sessionStorage.setItem('unverified_email', formData.email.trim());
      switchView('otp');
      return;
    }

    sessionStorage.setItem('unverified_email', formData.email.trim());
    switchView('otp');
  };

  const doVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    const supabase = createClient();

    const emailToVerify = formData.email || sessionStorage.getItem('unverified_email') || '';

    const { data: otpData, error } = await supabase.auth.verifyOtp({
      email: emailToVerify,
      token: formData.otp,
      type: 'signup'
    });

    setIsLoading(false);

    if (error) {
      toast({ title: 'Verification Failed', description: 'Invalid or expired verification code.', type: 'error' });
      return;
    }

    toast({ title: 'Account Verified', description: 'You are now signed in.', type: 'success' });

    if (otpData?.user) {
      const isAdmin = await checkAdminAndShowChoice(otpData.user);
      if (isAdmin) {
        return;
      }
    }

    handleSuccess();
  };

  const doResendOtp = async () => {
    if (cooldown > 0) return;

    setIsLoading(true);
    const supabase = createClient();
    const emailToVerify = formData.email || sessionStorage.getItem('unverified_email') || '';

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: emailToVerify,
      options: {
        emailRedirectTo: buildSignupRedirectUrl(),
      },
    });

    setIsLoading(false);

    if (error) {
      toast({ title: 'Error', description: 'Failed to resend code. Please try again later.', type: 'error' });
    } else {
      toast({ title: 'Code Sent', description: 'A new verification code has been sent to your email.', type: 'success' });
      setCooldown(60);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-md bg-white border border-border rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()} // prevent click from bubbling to backdrop
      >
        <div className="h-1.5 w-full bg-gradient-brand" />
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-2 z-10 rounded-full hover:bg-surface text-muted hover:text-ink transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 sm:p-7 max-h-[90vh] overflow-y-auto custom-scrollbar">
          {showAdminChoice ? (
            <div className="animate-in fade-in duration-200">
              {/* Header */}
              <div className="flex items-start gap-3.5 pr-8 mb-5">
                <div className="w-11 h-11 rounded-xl bg-gradient-brand text-white flex items-center justify-center shrink-0 shadow-sm">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-orange/10 text-brand-orange text-[10px] font-bold uppercase tracking-wider mb-1">
                    <Shield className="w-3 h-3" />
                    <span>{adminInfo?.role ? `${adminInfo.role} Access` : 'Admin Access'}</span>
                  </div>
                  <h2 id="auth-modal-title" className="text-xl font-extrabold font-heading text-ink leading-tight">
                    Choose Your Workspace
                  </h2>
                  <p className="text-xs text-muted mt-0.5 truncate">
                    Signed in as <span className="font-semibold text-ink">{adminInfo?.name || 'Administrator'}</span>
                    {adminInfo?.email ? ` · ${adminInfo.email}` : ''}
                  </p>
                </div>
              </div>

              {/* Destination Cards */}
              <div className="space-y-3 mb-5">
                <button
                  type="button"
                  onClick={() => handleAdminChoice('admin')}
                  className="w-full group p-4 rounded-xl border border-brand-orange/40 bg-gradient-to-r from-brand-orange/[0.06] to-brand-purple/[0.04] hover:border-brand-orange hover:shadow-md transition-all duration-200 flex items-center gap-3.5 text-left cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-gradient-brand text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform">
                    <LayoutDashboard className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-ink text-sm sm:text-base group-hover:text-brand-orange transition-colors">
                        Admin Control Center
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-orange/15 text-brand-orange">
                        Dashboard
                      </span>
                    </div>
                    <p className="text-xs text-body mt-0.5">
                      Properties, projects, enquiries CRM, CMS &amp; settings
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-brand-orange shrink-0 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={() => handleAdminChoice('buyer')}
                  className="w-full group p-4 rounded-xl border border-border bg-surface/60 hover:bg-white hover:border-brand-purple/40 hover:shadow-md transition-all duration-200 flex items-center gap-3.5 text-left cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-xl bg-white border border-border flex items-center justify-center shrink-0 group-hover:border-brand-purple/40 group-hover:bg-brand-purple/5 transition-colors">
                    <User className="w-5 h-5 text-ink group-hover:text-brand-purple transition-colors" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-ink text-sm sm:text-base group-hover:text-brand-purple transition-colors block">
                      Member Portal &amp; Profile
                    </span>
                    <p className="text-xs text-body mt-0.5">
                      View saved homes, enquiries &amp; buyer account
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted shrink-0 group-hover:text-brand-purple group-hover:translate-x-1 transition-all" />
                </button>
              </div>

              {/* Footer Dismiss */}
              <div className="pt-3 border-t border-border/70 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => handleAdminChoice('dismiss')}
                  className="text-xs font-semibold text-muted hover:text-ink px-3 py-1.5 rounded-lg hover:bg-surface transition-colors"
                >
                  Continue browsing website
                </button>
              </div>
            </div>
          ) : (
            <>
              {authView === 'login' && (
                <div>
                  <div className="text-center mb-6">
                    <h2 id="auth-modal-title" className="text-2xl font-bold text-ink mb-1">Welcome Back</h2>
                    <p className="text-body text-sm">Sign in to your Property Spot Homes account</p>
                  </div>

                  <Card hoverEffect={false} className="p-5 sm:p-6 mb-4">
                    <form onSubmit={doLogin} className="space-y-4">
                      <Input
                        id="auth-login-email"
                        label="Email Address"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        required
                        value={formData.email}
                        onChange={(e: any) => setFormData({ ...formData, email: e.target.value })}
                        icon={<Mail className="w-4 h-4" />}
                      />
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label htmlFor="auth-login-password" className="block text-xs font-semibold text-ink uppercase tracking-wider">Password</label>
                          <button
                            type="button"
                            onClick={handleForgotPassword}
                            className="text-xs text-brand-orange hover:underline font-medium"
                          >
                            Forgot Password?
                          </button>
                        </div>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted">
                            <Lock className="w-4 h-4" />
                          </div>
                          <input
                            id="auth-login-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            placeholder="••••••••"
                            required
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            className="flex w-full rounded-md border border-border bg-white px-4 py-3 pl-10 pr-10 text-sm text-ink placeholder:text-muted transition-colors focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted hover:text-ink"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <Button type="submit" variant="primary" className="w-full mt-2" isLoading={isLoading} disabled={isLoading}>
                        {isLoading ? 'Signing in...' : 'Sign In'}
                        {!isLoading && <LogIn className="w-4 h-4 ml-2" />}
                      </Button>
                    </form>

                    <div className="mt-5 text-center text-sm text-body">
                      Don&apos;t have an account?{' '}
                      <button type="button" onClick={() => switchView('register')} className="text-brand-orange font-bold hover:underline">
                        Register now
                      </button>
                    </div>
                  </Card>
                </div>
              )}

              {authView === 'register' && (
                <div>
                  <div className="text-center mb-6">
                    <h2 id="auth-modal-title" className="text-2xl font-bold text-ink mb-1">Create Account</h2>
                    <p className="text-body text-sm">Join Property Spot Homes today</p>
                  </div>

                  <Card hoverEffect={false} className="p-5 sm:p-6">
                    <form onSubmit={doRegister} className="space-y-4">
                      <Input
                        id="auth-register-name"
                        label="Full Name"
                        type="text"
                        autoComplete="name"
                        placeholder="John Doe"
                        required
                        value={formData.name}
                        onChange={(e: any) => setFormData({ ...formData, name: e.target.value })}
                        icon={<User className="w-4 h-4" />}
                      />
                      <Input
                        id="auth-register-phone"
                        label="Phone Number"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        placeholder="+91 98765 43210"
                        required
                        value={formData.phone}
                        onChange={(e: any) => setFormData({ ...formData, phone: e.target.value })}
                        icon={<Phone className="w-4 h-4" />}
                      />
                      <Input
                        id="auth-register-email"
                        label="Email Address"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        required
                        value={formData.email}
                        onChange={(e: any) => setFormData({ ...formData, email: e.target.value })}
                        icon={<Mail className="w-4 h-4" />}
                      />
                      <div className="space-y-1.5">
                        <span className="block text-xs font-semibold text-ink uppercase tracking-wider">
                          Looking To <span className="text-muted font-normal normal-case">(Optional)</span>
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                          {(['buy', 'rent', 'invest'] as const).map((option) => {
                            const selected = formData.intent === option;
                            return (
                              <button
                                key={option}
                                type="button"
                                onClick={() =>
                                  setFormData({
                                    ...formData,
                                    intent: selected ? '' : option,
                                  })
                                }
                                className={`py-2 px-3 rounded-md text-xs font-semibold border transition-colors capitalize ${
                                  selected
                                    ? 'bg-brand-orange text-white border-brand-orange shadow-sm'
                                    : 'bg-surface text-body border-border hover:border-brand-orange/50 hover:text-ink'
                                }`}
                              >
                                {option}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="auth-register-password" className="block text-xs font-semibold text-ink uppercase tracking-wider">Password</label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted">
                            <Lock className="w-4 h-4" />
                          </div>
                          <input
                            id="auth-register-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            minLength={8}
                            placeholder="Create a password (min 8 chars)"
                            required
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            className="flex w-full rounded-md border border-border bg-white px-4 py-3 pl-10 pr-10 text-sm text-ink placeholder:text-muted transition-colors focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((v) => !v)}
                            className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted hover:text-ink"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="text-[11px] text-body pt-1">
                        By registering, you agree to our{' '}
                        <Link href="/terms" target="_blank" className="text-brand-orange hover:underline">
                          Terms
                        </Link>{' '}
                        and{' '}
                        <Link href="/privacy-policy" target="_blank" className="text-brand-orange hover:underline">
                          Privacy Policy
                        </Link>.
                      </div>

                      <Button type="submit" variant="primary" className="w-full mt-2" isLoading={isLoading} disabled={isLoading}>
                        {isLoading ? 'Creating account...' : 'Create Account'}
                        {!isLoading && <UserPlus className="w-4 h-4 ml-2" />}
                      </Button>
                    </form>

                    <div className="mt-5 text-center text-sm text-body">
                      Already have an account?{' '}
                      <button type="button" onClick={() => switchView('login')} className="text-brand-orange font-bold hover:underline">
                        Sign in
                      </button>
                    </div>
                  </Card>
                </div>
              )}

              {authView === 'otp' && (
                <div>
                  <div className="text-center mb-6">
                    <h2 id="auth-modal-title" className="text-2xl font-bold text-ink mb-1">Verify Email</h2>
                    <p className="text-body text-sm px-4" role="status" aria-live="polite">
                      We&apos;ve sent a verification code to <span className="font-semibold">{formData.email || 'your email'}</span>
                    </p>
                  </div>

                  <Card hoverEffect={false} className="p-5 sm:p-6 text-center">
                    <form onSubmit={doVerifyOtp} className="space-y-5">
                      <div className="space-y-2">
                        <label htmlFor="auth-otp-code" className="block text-xs font-semibold text-ink uppercase tracking-wider">Enter Code</label>
                        <input
                          id="auth-otp-code"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          pattern="[0-9]*"
                          maxLength={8}
                          required
                          autoFocus
                          placeholder="••••••"
                          value={formData.otp}
                          onChange={(e) => setFormData({ ...formData, otp: e.target.value.replace(/\D/g, '') })}
                          className="w-48 mx-auto text-center tracking-[0.3em] text-2xl font-bold rounded-lg border border-border bg-white px-4 py-3 text-ink placeholder:text-muted transition-colors focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                        />
                        <p className="text-xs text-muted pt-1">
                          Received a confirmation link instead? Simply click the link in your email to complete verification.
                        </p>
                      </div>

                      <Button type="submit" variant="primary" className="w-full" isLoading={isLoading} disabled={isLoading || formData.otp.length < 6}>
                        {isLoading ? 'Verifying...' : 'Verify Account'}
                      </Button>
                    </form>

                    <div className="mt-6 flex flex-col items-center gap-3">
                      <button
                        type="button"
                        onClick={doResendOtp}
                        disabled={isLoading || cooldown > 0}
                        className="flex items-center gap-1.5 text-sm text-brand-orange font-semibold hover:underline disabled:opacity-50 disabled:no-underline transition-opacity"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend Code'}
                      </button>
                      <button type="button" onClick={() => switchView('login')} className="text-xs text-body hover:text-ink hover:underline">
                        Back to login
                      </button>
                    </div>
                  </Card>
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  );
}
