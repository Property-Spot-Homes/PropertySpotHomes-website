import React from 'react';
import Logo from '@/components/ui/Logo';

interface PageLoaderProps {
  label?: string;
  fullScreen?: boolean;
}

export function PageLoader({ label = 'Loading Property Spot Homes...', fullScreen = false }: PageLoaderProps) {
  return (
    <div
      className={
        fullScreen
          ? 'fixed inset-0 z-[9998] flex flex-col items-center justify-center bg-white/85 backdrop-blur-md'
          : 'min-h-[100svh] w-full flex flex-col items-center justify-center py-16 px-4'
      }
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="relative flex items-center justify-center">
        {/* Outer rotating gradient ring */}
        <div className="h-20 w-20 rounded-full border-4 border-brand-orange/15 border-t-brand-orange border-r-brand-purple animate-spin" />
        {/* Inner counter-glow */}
        <div className="absolute h-14 w-14 rounded-full bg-white shadow-sm flex items-center justify-center px-1.5 overflow-hidden">
          <Logo className="w-11 h-auto animate-pulse" />
        </div>
      </div>

      <p className="mt-4 text-sm font-semibold text-ink tracking-wide animate-pulse">
        {label}
      </p>
      <div className="mt-2 h-1 w-28 overflow-hidden rounded-full bg-gray-200">
        <div className="h-full w-1/2 rounded-full bg-gradient-brand animate-[pulse_1.2s_ease-in-out_infinite]" />
      </div>
    </div>
  );
}
