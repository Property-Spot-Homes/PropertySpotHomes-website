import type { Metadata } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';
import { Suspense } from 'react';
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics';
import { ToastProvider } from '@/components/ui/Toast';
import { PublicLayoutWrapper } from '@/components/layout/PublicLayoutWrapper';
import { AuthModalProvider } from '@/components/auth/AuthModalProvider';
import { NavigationProgress } from '@/components/ui/NavigationProgress';
import { getGlobalSettings } from '@/lib/api/global-settings';
import { getFooterCompanyLinks } from '@/lib/api/site-settings';
import { SITE_URL, DEFAULT_OG_IMAGE_URL } from '@/lib/seo/metadata';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'optional',
});

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'optional',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Property Spot Homes',
  description: 'Discover properties for buy and rent across Naigaon, Vasai, Virar, Nalasopara, and Andheri corridor. Verified listings, direct lead connection, zero hassle.',
  keywords: ['Property Spot', 'Real Estate Virar', 'Flats in Naigaon', 'Flats in Vasai', 'Mumbai Western Suburbs'],
  icons: {
    icon: [
      { url: '/icon.png', type: 'image/png', sizes: '192x192' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'Property Spot Homes',
    description: 'Discover properties for buy and rent across Naigaon, Vasai, Virar, Nalasopara, and Andheri corridor. Verified listings, direct lead connection, zero hassle.',
    url: SITE_URL,
    siteName: 'Property Spot Homes',
    images: [
      {
        url: DEFAULT_OG_IMAGE_URL,
        width: 1200,
        height: 630,
        type: 'image/jpeg',
        alt: 'Property Spot Homes Private Limited',
      },
    ],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Property Spot Homes',
    description: 'Discover properties for buy and rent across Naigaon, Vasai, Virar, Nalasopara, and Andheri corridor.',
    images: [DEFAULT_OG_IMAGE_URL],
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [globalSettings, footerLinks] = await Promise.all([
    getGlobalSettings(),
    getFooterCompanyLinks(),
  ]);

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: 'Property Spot Homes Private Limited',
    alternateName: 'Property Spot Homes',
    url: 'https://propertyspothomes.com',
    logo: 'https://propertyspothomes.com/icon.png',
    telephone: globalSettings.contact_phone?.trim() || '+91 72197 65947',
    email: globalSettings.contact_email?.trim() || 'official@propertyspothomes.com',
    identifier: {
      '@type': 'PropertyValue',
      name: 'MahaRERA Registration Number',
      value: 'A041242604001',
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress:
        globalSettings.office_address?.trim() ||
        "Shop 12/13, 2nd Floor, The Midtown, Virar Nalasopara Link Road, Near St. Anne's High School, Sri Prastha Complex, Nalasopara West",
      addressLocality: 'Palghar',
      addressRegion: 'Maharashtra',
      postalCode: '401203',
      addressCountry: 'IN',
    },
    areaServed: [
      'Palghar',
      'Boisar',
      'Virar',
      'Nalasopara',
      'Vasai',
      'Naigaon',
      'Mira-Bhayandar',
      'Mumbai Western Suburbs',
    ],
  };

  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable}`} suppressHydrationWarning>
      <body className="min-h-screen flex flex-col font-body bg-surface text-body antialiased" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(orgJsonLd).replace(/</g, '\\u003c'),
          }}
        />
        <NavigationProgress />
        <ToastProvider>
          <AuthModalProvider>
            <PublicLayoutWrapper globalSettings={globalSettings} footerLinks={footerLinks}>
              {children}
            </PublicLayoutWrapper>
          </AuthModalProvider>
        </ToastProvider>
        <Suspense fallback={null}>
          <GoogleAnalytics />
        </Suspense>
      </body>
    </html>
  );
}
