'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { cn } from '@/components/ui/Button';
import { useAuthSession } from '@/components/auth/AuthModalProvider';

export function ProtectedPropertyContent({
  children,
  compact = false,
  lockLabel = 'Login to View Price',
}: {
  children: React.ReactNode;
  compact?: boolean;
  lockLabel?: string;
}) {
  const { isLoggedIn } = useAuthSession();
  const router = useRouter();

  if (isLoggedIn === true) {
    return <>{children}</>;
  }

  const isLocked = isLoggedIn === false;

  return (
    <div className={cn('relative group', compact && 'overflow-hidden rounded-xl')}>
      <div
        className={cn(
          'transition-opacity duration-200',
          isLocked
            ? 'blur-md pointer-events-none opacity-35 select-none'
            : 'blur-sm pointer-events-none opacity-45 select-none'
        )}
      >
        {children}
      </div>

      {isLocked && (
        <div
          className={cn(
            'absolute inset-0 z-10 flex justify-center px-4',
            compact ? 'items-center bg-white/60 backdrop-blur-[2px]' : 'items-start pt-8 sm:pt-14'
          )}
        >
          {compact ? (
            <button
              type="button"
              onClick={() => router.push('?auth=login', { scroll: false })}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-gradient-brand text-white px-5 py-2.5 text-xs sm:text-sm font-bold shadow-brand hover:opacity-95 transition-opacity"
            >
              <Lock className="w-3.5 h-3.5" />
              {lockLabel}
            </button>
          ) : (
            <div className="bg-white/95 p-6 sm:p-8 rounded-2xl shadow-2xl text-center max-w-md border border-border backdrop-blur-xl">
              <div className="w-12 h-12 bg-brand-orange/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Lock className="w-6 h-6 text-brand-orange" />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-ink mb-2">
                Members Only Content
              </h2>
              <p className="text-sm text-body mb-6">
                Create a free account or sign in to unlock full property pricing, MahaRERA details, floor plans, exact location maps, and direct enquiries.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => router.push('?auth=register', { scroll: false })}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-gradient-brand text-white px-6 py-3 text-sm font-bold shadow-brand hover:opacity-95 transition-opacity"
                >
                  Register Free
                </button>
                <button
                  type="button"
                  onClick={() => router.push('?auth=login', { scroll: false })}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-border bg-white text-ink px-6 py-3 text-sm font-bold hover:border-brand-orange hover:text-brand-orange transition-colors"
                >
                  Sign In
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
