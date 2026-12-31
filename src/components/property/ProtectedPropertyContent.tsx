'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Layers, Lock, MapPin } from 'lucide-react';
import { cn } from '@/components/ui/Button';
import { useAuthSession } from '@/components/auth/AuthModalProvider';
import { buildAuthQueryHref, type GatedFeatureType } from '@/lib/utils/member-gate';

const DEFAULT_SUBTITLES: Record<GatedFeatureType, string> = {
  floor_plan:
    'Create a free account or sign in to view detailed room dimensions and downloadable layout floor plans.',
  brochure:
    'Create a free account or sign in to download the official PDF brochure and complete specification sheet.',
  map:
    'Create a free account or sign in to unlock the exact street address, interactive map pin, and Google Maps directions.',
  general:
    'Create a free account or sign in to unlock floor plans, official PDF brochures, and interactive location maps.',
};

function FeatureIcon({ type }: { type: GatedFeatureType }) {
  if (type === 'floor_plan') return <Layers className="w-5 h-5" aria-hidden="true" />;
  if (type === 'brochure') return <FileText className="w-5 h-5" aria-hidden="true" />;
  if (type === 'map') return <MapPin className="w-5 h-5" aria-hidden="true" />;
  return <Lock className="w-5 h-5" aria-hidden="true" />;
}

export function ProtectedPropertyContent({
  children,
  lockTitle = 'Register to Unlock',
  subtitle,
  featureType = 'general',
  variant = 'card',
}: {
  children: React.ReactNode;
  lockTitle?: string;
  subtitle?: string;
  featureType?: GatedFeatureType;
  variant?: 'card' | 'overlay';
}) {
  const { isLoggedIn } = useAuthSession();
  const router = useRouter();

  if (isLoggedIn === true) {
    return <>{children}</>;
  }

  const openAuth = (mode: 'register' | 'login') => {
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    const search = typeof window !== 'undefined' ? window.location.search : '';
    router.push(buildAuthQueryHref(mode, pathname, search), { scroll: false });
  };

  if (isLoggedIn === null) {
    return (
      <div
        className="rounded-2xl border border-border bg-white/80 p-6 animate-pulse space-y-3"
        aria-busy="true"
      >
        <div className="h-4 w-36 rounded bg-gray-200" />
        <div className="h-6 w-64 max-w-full rounded bg-gray-200" />
        <div className="h-10 w-48 rounded-full bg-gray-200" />
      </div>
    );
  }

  const resolvedSubtitle = subtitle || DEFAULT_SUBTITLES[featureType];

  if (variant === 'overlay') {
    return (
      <div className="relative rounded-2xl overflow-hidden min-h-[280px]">
        <div className="blur-md opacity-30 select-none pointer-events-none">
          {children}
        </div>
        <div className="absolute inset-0 z-10 flex items-center justify-center p-4 sm:p-6">
          <div className="bg-white/95 p-5 sm:p-7 rounded-2xl shadow-2xl text-center w-full max-w-md border border-brand-orange/20 backdrop-blur-xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange/10 border border-brand-orange/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-orange mb-3">
              <Lock className="w-3.5 h-3.5" />
              <span>Free Member Access</span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold font-heading text-ink mb-2">
              {lockTitle}
            </h3>
            <p className="text-xs sm:text-sm text-body leading-relaxed mb-5">
              {resolvedSubtitle}
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="inline-flex min-h-[44px] w-full sm:w-auto flex-1 items-center justify-center rounded-full bg-gradient-brand text-white px-5 py-2.5 text-sm font-bold shadow-brand hover:opacity-95 transition-opacity"
              >
                Register Free
              </button>
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="inline-flex min-h-[44px] w-full sm:w-auto flex-1 items-center justify-center rounded-full border border-border bg-white text-ink px-5 py-2.5 text-sm font-bold hover:border-brand-orange hover:text-brand-orange transition-colors"
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'relative rounded-2xl border border-brand-orange/25 bg-gradient-to-br from-brand-orange/[0.04] via-white to-brand-purple/[0.04] p-5 sm:p-6 shadow-sm'
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-brand-orange/10 border border-brand-orange/20 text-brand-orange flex items-center justify-center shrink-0">
            <FeatureIcon type={featureType} />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-brand-orange">
              <Lock className="w-3 h-3 shrink-0" />
              <span>Register to Unlock</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold font-heading text-ink leading-snug">
              {lockTitle}
            </h3>
            <p className="text-xs sm:text-sm text-body leading-relaxed">
              {resolvedSubtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => openAuth('register')}
            className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-full bg-gradient-brand text-white px-5 py-2.5 text-xs sm:text-sm font-bold shadow-brand hover:opacity-95 transition-opacity whitespace-nowrap"
          >
            Register Free
          </button>
          <button
            type="button"
            onClick={() => openAuth('login')}
            className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-full border border-border bg-white text-ink px-5 py-2.5 text-xs sm:text-sm font-bold hover:border-brand-orange hover:text-brand-orange transition-colors whitespace-nowrap"
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
}
