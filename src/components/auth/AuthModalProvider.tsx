'use client';

import React, { Suspense, createContext, useContext, useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { AuthModal } from './AuthModal';
import { RegistrationPromptPopup } from './RegistrationPromptPopup';

export interface AuthSessionState {
  isLoggedIn: boolean | null;
  userId: string | null;
  email: string | null;
}

const AuthSessionContext = createContext<AuthSessionState>({
  isLoggedIn: null,
  userId: null,
  email: null,
});

export function useAuthSession(): AuthSessionState {
  return useContext(AuthSessionContext);
}

// Manages app-wide auth session state, URL-driven ?auth=login/register modal,
// and the 10-second registration prompt for unregistered visitors on open pages.
export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const [sessionState, setSessionState] = useState<AuthSessionState>({
    isLoggedIn: null,
    userId: null,
    email: null,
  });

  useEffect(() => {
    let isMounted = true;
    const supabase = createClient();

    const syncSession = (user: { id: string; email?: string | null } | null) => {
      if (!isMounted) return;
      setSessionState({
        isLoggedIn: Boolean(user),
        userId: user?.id ?? null,
        email: user?.email ?? null,
      });
    };

    supabase.auth
      .getSession()
      .then(({ data }) => {
        syncSession(data.session?.user ?? null);
      })
      .catch(() => {
        syncSession(null);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      syncSession(session?.user ?? null);
    });

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  return (
    <AuthSessionContext.Provider value={sessionState}>
      {children}
      <Suspense fallback={null}>
        <AuthModal />
        <RegistrationPromptPopup />
      </Suspense>
    </AuthSessionContext.Provider>
  );
}
