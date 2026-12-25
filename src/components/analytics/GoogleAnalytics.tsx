'use client';

import Script from 'next/script';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

const GA_ID = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;

export function GoogleAnalytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTrackedUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const query = searchParams.toString();
    const url = pathname + (query ? `?${query}` : '');

    // Initial load page_view is handled by gtag('config', ...); only emit on subsequent route changes
    if (lastTrackedUrlRef.current === null) {
      lastTrackedUrlRef.current = url;
      return;
    }
    if (lastTrackedUrlRef.current === url) return;
    lastTrackedUrlRef.current = url;

    if (!GA_ID || GA_ID === 'G-XXXXXXXXXX' || typeof window === 'undefined' || !window.gtag) return;
    window.gtag('event', 'page_view', { page_path: url });
  }, [pathname, searchParams]);

  if (!GA_ID || GA_ID === 'G-XXXXXXXXXX') return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}', { page_path: window.location.pathname });
        `}
      </Script>
    </>
  );
}
