'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Lock } from 'lucide-react';
import { cn } from '@/components/ui/Button';
import { useAuthSession } from '@/components/auth/AuthModalProvider';

export function ProtectedPropertyContent({
  children,
  lockTitle = 'Members Only Content',
}: {
  children: React.ReactNode;
  lockTitle?: string;
}) {
  const { isLoggedIn } = useAuthSession();
  const router = useRouter();

  if (isLoggedIn === true) {
    return <>{children}</>;
  }

  const isLocked = isLoggedIn === false;

  return (
    <div className="relative rounded-2xl overflow-hidden">
      <div
        className={cn(
          'transition-opacity duration-200 select-none pointer-events-none',
          isLocked ? 'blur-md opacity-30' : 'blur-sm opacity-45'
        )}
      >
        {children}
      </div>

      {isLocked && (
        <div className="absolute inset-0 z-10 flex items-start justify-center px-3 sm:px-6 pt-8 sm:pt-16">
          <div className="bg-white/95 p-5 sm:p-8 rounded-2xl shadow-2xl text-center w-full max-w-md border border-brand-orange/20 backdrop-blur-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange/10 border border-brand-orange/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-orange mb-4">
              <Lock className="w-3.5 h-3.5" />
              <span>Members-Only Access</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold font-heading text-ink mb-2">
              {lockTitle}
            </h2>

            <p className="text-xs sm:text-sm text-body leading-relaxed mb-5">
              Sign in or create a free account to unlock complete pricing, HD photos, MahaRERA details, floor plans, and direct enquiries.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 mb-6 text-[11px] font-semibold text-ink">
              <span className="inline-flex items-center gap-1 rounded-full bg-surface border border-border px-2.5 py-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Live Pricing
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-surface border border-border px-2.5 py-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Photos &amp; Floor Plans
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-surface border border-border px-2.5 py-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                RERA &amp; Map
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 justify-center">
              <button
                type="button"
                onClick={() => router.push('?auth=register', { scroll: false })}
                className="inline-flex min-h-[44px] w-full sm:w-auto flex-1 items-center justify-center rounded-full bg-gradient-brand text-white px-6 py-2.5 text-sm font-bold shadow-brand hover:opacity-95 transition-opacity"
              >
                Register Free
              </button>
              <button
                type="button"
                onClick={() => router.push('?auth=login', { scroll: false })}
                className="inline-flex min-h-[44px] w-full sm:w-auto flex-1 items-center justify-center rounded-full border border-border bg-white text-ink px-6 py-2.5 text-sm font-bold hover:border-brand-orange hover:text-brand-orange transition-colors"
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
