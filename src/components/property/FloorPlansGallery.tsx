'use client';

import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ExternalLink, FileText, Layers, Lock } from 'lucide-react';
import { useAuthSession } from '@/components/auth/AuthModalProvider';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import { buildAuthQueryHref } from '@/lib/utils/member-gate';
import type { ResolvedMediaItem } from '@/lib/utils/effective-media';

interface FloorPlanDisplayItem extends ResolvedMediaItem {
  label?: string;
}

export function FloorPlansGallery({
  title,
  floorPlans,
}: {
  title: string;
  floorPlans: FloorPlanDisplayItem[];
}) {
  const { isLoggedIn } = useAuthSession();
  const router = useRouter();

  if (!floorPlans || floorPlans.length === 0) {
    return null;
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

  if (isLoggedIn === false) {
    return (
      <div className="relative rounded-2xl border border-brand-orange/25 bg-gradient-to-br from-brand-orange/[0.04] via-white to-brand-purple/[0.04] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-brand-orange/10 border border-brand-orange/20 text-brand-orange flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-brand-orange">
                <Lock className="w-3 h-3 shrink-0" />
                <span>Members Only</span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold font-heading text-ink leading-snug">
                Sign In or Register to View {floorPlans.length === 1 ? 'Floor Plan' : `${floorPlans.length} Floor Plans`}
              </h2>
              <p className="text-xs sm:text-sm text-body leading-relaxed">
                Create a free account or sign in to view exact layout floor plans and room dimensions for {title}.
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

  return (
    <div className="bg-white rounded-2xl p-6 sm:p-8 border border-border shadow-sm space-y-4">
      <div>
        <h2 className="text-xl font-bold font-heading text-ink">Floor Plans</h2>
        <p className="text-xs text-muted mt-0.5">
          Layout dimensions and unit plans for {title}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {floorPlans.map((fp, idx) => {
          const isPdf = fp.kind === 'document' || /\.pdf(\?|$)/i.test(fp.url);
          const itemLabel = fp.label || `Floor Plan ${idx + 1}`;

          if (isPdf) {
            return (
              <a
                key={`${fp.url}-${idx}`}
                href={fp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface/60 p-4 hover:border-brand-orange transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-brand-orange/10 text-brand-orange flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink truncate">{itemLabel}</p>
                    <p className="text-xs text-muted">PDF Floor Plan</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-orange shrink-0">
                  <span>View PDF</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </span>
              </a>
            );
          }

          return (
            <div
              key={`${fp.url}-${idx}`}
              className="rounded-xl border border-border overflow-hidden bg-surface/40 flex flex-col"
            >
              <a
                href={fp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="relative block aspect-[4/3] w-full bg-gray-100 group"
              >
                <Image
                  src={fp.url}
                  alt={`${title} — ${itemLabel}`}
                  fill
                  sizes="(max-width: 640px) 100vw, 420px"
                  unoptimized={!isConfiguredNextImageSrc(fp.url)}
                  className="object-contain p-2 group-hover:scale-[1.02] transition-transform duration-300"
                />
              </a>
              <div className="px-3.5 py-2.5 bg-white border-t border-border flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink truncate">
                  {itemLabel}
                </span>
                <a
                  href={fp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-orange hover:underline shrink-0"
                >
                  <span>Full View</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
