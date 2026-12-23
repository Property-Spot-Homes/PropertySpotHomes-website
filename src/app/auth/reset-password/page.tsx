'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Eye, EyeOff, Lock, AlertTriangle, Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { createClient } from '@/utils/supabase/client';

type RecoveryState = 'verifying' | 'ready' | 'invalid' | 'success';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [state, setState] = useState<RecoveryState>('verifying');
  const [errorMessage, setErrorMessage] = useState<string>(
    'This password reset link is invalid or has expired.'
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setState('ready');
      }
    });

    async function verifyRecoverySession() {
      const code = searchParams.get('code');
      const errorDesc = searchParams.get('error_description');

      if (errorDesc) {
        if (!active) return;
        setErrorMessage('This password reset link has expired or already been used.');
        setState('invalid');
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!active) return;
        if (error) {
          setErrorMessage('This password reset link is invalid or has expired. Please request a new one.');
          setState('invalid');
          return;
        }
        setState('ready');
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      if (!active) return;
      if (sessionData.session) {
        setState('ready');
      } else {
        // Allow brief hash-fragment processing before declaring invalid
        setTimeout(async () => {
          if (!active) return;
          const { data: retryData } = await supabase.auth.getSession();
          if (!active) return;
          if (retryData.session) {
            setState('ready');
          } else {
            setErrorMessage('No active recovery session was found. Please request a new reset link.');
            setState('invalid');
          }
        }, 500);
      }
    }

    verifyRecoverySession();

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, [searchParams]);

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast({
        title: 'Password Too Short',
        description: 'Password must be at least 8 characters long.',
        type: 'error',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({
        title: 'Passwords Do Not Match',
        description: 'Please enter the exact same password in both fields.',
        type: 'error',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        toast({
          title: 'Reset Failed',
          description: error.message || 'Unable to update password. Please request a new link.',
          type: 'error',
        });
        return;
      }

      setState('success');
      toast({
        title: 'Password Updated',
        description: 'Your password has been reset successfully.',
        type: 'success',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] bg-surface flex items-center justify-center px-4 py-12">
      <Card hoverEffect={false} className="w-full max-w-md p-6 sm:p-8 space-y-6">
        {state === 'verifying' && (
          <div className="text-center py-6 space-y-3" role="status" aria-live="polite">
            <Loader2 className="w-8 h-8 text-brand-orange animate-spin mx-auto" />
            <h1 className="text-xl font-bold text-ink">Verifying Reset Link</h1>
            <p className="text-sm text-body">Please wait while we validate your recovery session...</p>
          </div>
        )}

        {state === 'invalid' && (
          <div className="text-center py-4 space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-ink">Reset Link Expired or Invalid</h1>
            <p className="text-sm text-body">{errorMessage}</p>
            <div className="flex flex-col gap-2.5 pt-2">
              <Link href="/?auth=login">
                <Button variant="primary" className="w-full">
                  Back to Sign In
                </Button>
              </Link>
              <Link href="/" className="text-xs text-muted hover:text-ink hover:underline">
                Return to Home
              </Link>
            </div>
          </div>
        )}

        {state === 'ready' && (
          <div>
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold text-ink">Set New Password</h1>
              <p className="text-sm text-body mt-1">
                Choose a strong password (minimum 8 characters) for your account.
              </p>
            </div>

            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="recovery-new-password"
                  className="block text-xs font-semibold text-ink uppercase tracking-wider"
                >
                  New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="recovery-new-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="flex w-full rounded-md border border-border bg-white px-4 py-3 pl-10 pr-10 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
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

              <div className="space-y-1.5">
                <label
                  htmlFor="recovery-confirm-password"
                  className="block text-xs font-semibold text-ink uppercase tracking-wider"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="recovery-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className="flex w-full rounded-md border border-border bg-white px-4 py-3 pl-10 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                isLoading={isSubmitting}
                disabled={isSubmitting}
              >
                Update Password
              </Button>
            </form>
          </div>
        )}

        {state === 'success' && (
          <div className="text-center py-4 space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-ink">Password Updated</h1>
            <p className="text-sm text-body">
              Your new password is active. You can now access your account.
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <Button
                type="button"
                variant="primary"
                className="w-full"
                onClick={() => router.push('/profile')}
              >
                Go to Profile
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-[75vh] bg-surface" />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
