'use client';

import React, { useEffect, useState, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, setIsNavigating] = useState(false);
  const [showOverlaySpinner, setShowOverlaySpinner] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const overlayDelayRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopNavigation = React.useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (safetyRef.current) clearTimeout(safetyRef.current);
    if (overlayDelayRef.current) clearTimeout(overlayDelayRef.current);
    setProgress(100);
    setShowOverlaySpinner(false);
    setTimeout(() => {
      setIsNavigating(false);
      setProgress(0);
    }, 180);
  }, []);

  const startNavigation = React.useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (safetyRef.current) clearTimeout(safetyRef.current);
    if (overlayDelayRef.current) clearTimeout(overlayDelayRef.current);

    setIsNavigating(true);
    setProgress(18);

    timerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        return prev + Math.max(1, (90 - prev) * 0.12);
      });
    }, 120);

    // Show subtle branded pill spinner only if transition takes > 200ms
    overlayDelayRef.current = setTimeout(() => {
      setShowOverlaySpinner(true);
    }, 200);

    safetyRef.current = setTimeout(() => {
      stopNavigation();
    }, 8000);
  }, [stopNavigation]);

  // Complete bar whenever route finishes changing
  useEffect(() => {
    if (isNavigating) {
      stopNavigation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  // Intercept internal Link clicks & custom navigation events
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement)?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || anchor.target === '_blank' || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('http')) {
        return;
      }

      const currentUrl = pathname + (searchParams.toString() ? `?${searchParams.toString()}` : '');
      if (href === currentUrl) return;

      startNavigation();
    };

    const handleCustomStart = () => startNavigation();

    document.addEventListener('click', handleClick);
    window.addEventListener('nav-start', handleCustomStart);

    return () => {
      document.removeEventListener('click', handleClick);
      window.removeEventListener('nav-start', handleCustomStart);
      if (timerRef.current) clearInterval(timerRef.current);
      if (safetyRef.current) clearTimeout(safetyRef.current);
      if (overlayDelayRef.current) clearTimeout(overlayDelayRef.current);
    };
  }, [pathname, searchParams, startNavigation]);

  if (!isNavigating && progress === 0) return null;

  return (
    <>
      <div
        className="fixed top-0 left-0 right-0 z-[9999] h-[3px] pointer-events-none bg-transparent"
        aria-hidden="true"
      >
        <div
          className="h-full bg-gradient-brand-h shadow-[0_0_10px_rgba(232,96,63,0.7)] transition-all duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {showOverlaySpinner && (
        <div
          className="fixed top-5 right-5 z-[9999] pointer-events-none flex items-center gap-2 rounded-full bg-white/95 backdrop-blur-md border border-border px-3.5 py-1.5 shadow-lg text-xs font-semibold text-ink animate-in fade-in duration-150"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="w-3.5 h-3.5 text-brand-orange animate-spin" />
          <span>Loading...</span>
        </div>
      )}
    </>
  );
}

export function NavigationProgress() {
  return (
    <React.Suspense fallback={null}>
      <NavigationProgressInner />
    </React.Suspense>
  );
}
