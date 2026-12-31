'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Bookmark, CheckCircle2, LogIn, UserPlus, X } from 'lucide-react';
import { useAuthSession } from './AuthModalProvider';
import {
  getNextRegistrationPromptDelayMs,
  hasSeenRegistrationPrompt,
  markRegistrationPromptSeen,
} from '@/lib/utils/registration-prompt';

function isAnyModalOpenInDom(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));
}

export function RegistrationPromptPopup() {
  const { isLoggedIn } = useAuthSession();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [hasSeenInSession, setHasSeenInSession] = useState(true);
  const [modalTick, setModalTick] = useState(0);

  const authParam = searchParams.get('auth');

  useEffect(() => {
    setHasSeenInSession(hasSeenRegistrationPrompt());
  }, []);

  useEffect(() => {
    const handleModalChange = () => setModalTick((t) => t + 1);
    window.addEventListener('ps-modal-change', handleModalChange);
    return () => window.removeEventListener('ps-modal-change', handleModalChange);
  }, []);

  useEffect(() => {
    if (isLoggedIn === true || authParam) {
      setIsOpen(false);
    }
  }, [isLoggedIn, authParam]);

  useEffect(() => {
    if (isOpen) return;

    const delayMs = getNextRegistrationPromptDelayMs({
      isLoggedIn,
      authParam,
      pathname,
      hasSeenInSession,
      hasOtherModalOpen: isAnyModalOpenInDom(),
    });

    if (delayMs === null) {
      return;
    }

    const timer = window.setTimeout(() => {
      if (isAnyModalOpenInDom() || hasSeenRegistrationPrompt()) {
        return;
      }
      markRegistrationPromptSeen();
      setHasSeenInSession(true);
      setIsOpen(true);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isLoggedIn, authParam, pathname, hasSeenInSession, isOpen, modalTick]);

  const dismiss = () => {
    markRegistrationPromptSeen();
    setHasSeenInSession(true);
    setIsOpen(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const openAuthModal = (mode: 'register' | 'login') => {
    dismiss();
    const params = new URLSearchParams(searchParams.toString());
    params.set('auth', mode);
    router.push(`${pathname || '/'}?${params.toString()}`, { scroll: false });
  };

  if (!isOpen || isLoggedIn !== false) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reg-prompt-title"
      onClick={dismiss}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-white border border-border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full bg-gradient-brand" />

        <button
          type="button"
          onClick={dismiss}
          aria-label="Close sign-in prompt"
          className="absolute top-4 right-4 p-2 rounded-full text-muted hover:text-ink hover:bg-surface transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-3 pr-8">
            <div className="w-11 h-11 rounded-2xl bg-brand-orange/10 text-brand-orange flex items-center justify-center shrink-0">
              <Bookmark className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-brand-purple">
                Optional Free Account
              </span>
              <h2 id="reg-prompt-title" className="text-lg sm:text-xl font-extrabold font-heading text-ink leading-tight">
                Save Your Favourite Properties &amp; Searches
              </h2>
            </div>
          </div>

          <p className="text-sm text-body leading-relaxed">
            You can browse freely without an account. Sign in anytime (optional) to shortlist homes, save search filters, and revisit your saved list from any device.
          </p>

          <ul className="space-y-2 text-xs sm:text-sm text-ink bg-surface rounded-xl p-4 border border-border/70">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Save favourite properties to your personal shortlist</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Store custom locality &amp; budget search alerts</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Track your site visit enquiries and support tickets</span>
            </li>
          </ul>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-brand text-white text-sm font-bold shadow-brand hover:opacity-95 transition-opacity px-5 py-2.5"
            >
              <UserPlus className="w-4 h-4" />
              Create Free Account
            </button>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-brand-orange hover:underline"
              >
                <LogIn className="w-3.5 h-3.5" />
                Already registered? Sign In
              </button>
              <button
                type="button"
                onClick={dismiss}
                className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-border px-3.5 py-1.5 text-xs font-semibold text-body hover:text-ink hover:bg-surface transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
