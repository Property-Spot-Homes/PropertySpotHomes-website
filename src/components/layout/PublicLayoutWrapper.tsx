'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { FloatingContact } from '@/components/layout/FloatingContact';
import { AiChatWidget } from '@/components/ui/AiChatWidget';
import { isPublicAiChatbotEnabled } from '@/lib/utils/ai-visibility';
import type { GlobalSettings } from '@/lib/api/global-settings';
import type { FooterCompanyLink } from '@/lib/api/site-settings';

interface PublicLayoutWrapperProps {
  children: React.ReactNode;
  globalSettings?: GlobalSettings;
  footerLinks?: FooterCompanyLink[];
}

export function PublicLayoutWrapper({
  children,
  globalSettings,
  footerLinks,
}: PublicLayoutWrapperProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  if (isAdminRoute) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar initialPhone={globalSettings?.contact_phone} />
      <main className="flex-1">{children}</main>
      <Footer initialLinks={footerLinks} initialSettings={globalSettings} />
      <FloatingContact
        initialPhone={globalSettings?.contact_phone}
        initialWhatsapp={globalSettings?.whatsapp_number}
      />
      {isPublicAiChatbotEnabled(globalSettings) && (
        <AiChatWidget initialGreeting={globalSettings?.ai_greeting} />
      )}
    </>
  );
}
