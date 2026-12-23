'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Edit, Globe, ExternalLink } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface AdminPageCard {
  id: string;
  name: string;
  url: string;
  status: 'Published' | 'Live DB';
  lastEdited: string;
  adminUrl: string;
}

export default function PagesManagement() {
  const router = useRouter();

  const pages: AdminPageCard[] = [
    // Core Pages
    { id: 'homepage', name: 'Homepage', url: '/', status: 'Published', lastEdited: 'CMS Managed', adminUrl: '/admin/pages/homepage' },
    { id: 'price-insights', name: 'Property Price Insights', url: '/price-insights/[locality]', status: 'Live DB', lastEdited: 'Live DB', adminUrl: '/admin/pages/insights' },
    { id: 'insights-data', name: 'Insights Market Data & CSV', url: 'Ready Reckoner & IGR Data', status: 'Live DB', lastEdited: 'Live DB', adminUrl: '/admin/pages/insights/data' },
    { id: 'about', name: 'About Us', url: '/about', status: 'Published', lastEdited: 'CMS Managed', adminUrl: '/admin/pages/about' },
    { id: 'contact', name: 'Contact Us', url: '/contact', status: 'Published', lastEdited: 'CMS Managed', adminUrl: '/admin/pages/contact' },
    { id: 'careers', name: 'Careers', url: '/careers', status: 'Published', lastEdited: 'CMS Managed', adminUrl: '/admin/pages/careers' },

    // SEO & Social
    { id: 'areas', name: 'Locality SEO Pages', url: '/properties-in-[slug]', status: 'Published', lastEdited: 'Templates', adminUrl: '/admin/pages/locality-seo' },
    { id: 'social-media', name: 'Social Media', url: '/ (Widget)', status: 'Published', lastEdited: 'CMS Managed', adminUrl: '/admin/pages/social-media' },

    // Legal (Footer Column)
    { id: 'privacy', name: 'Privacy Policy', url: '/privacy-policy', status: 'Published', lastEdited: 'CMS Managed', adminUrl: '/admin/pages/legal?page=privacy-policy' },
    { id: 'terms', name: 'Terms of Service', url: '/terms', status: 'Published', lastEdited: 'CMS Managed', adminUrl: '/admin/pages/legal?page=terms' },
    { id: 'disclaimer', name: 'Legal Disclaimer', url: '/disclaimer', status: 'Published', lastEdited: 'CMS Managed', adminUrl: '/admin/pages/legal?page=disclaimer' },
    { id: 'cookie', name: 'Cookie Policy', url: '/cookie-policy', status: 'Published', lastEdited: 'CMS Managed', adminUrl: '/admin/pages/legal?page=cookie-policy' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Pages Management</h1>
        <p className="text-body text-sm mt-1">
          Edit public website pages, SEO templates, contact details, and legal policies without touching code.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pages.map((page) => (
          <Card key={page.id} hoverEffect={false} className="p-6 flex flex-col h-full">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-brand-orange/10 rounded-lg text-brand-orange">
                <FileText className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold px-2 py-1 rounded-full bg-green-100 text-green-700">
                {page.status}
              </span>
            </div>

            <h3 className="text-lg font-bold text-ink mb-1">{page.name}</h3>
            <div className="flex items-center text-sm text-body mb-6">
              <Globe className="w-3.5 h-3.5 mr-1 shrink-0" />
              <span className="truncate">{page.url}</span>
            </div>

            <div className="mt-auto flex justify-between items-center pt-4 border-t border-border gap-2">
              <span className="text-xs text-muted">{page.lastEdited}</span>
              <div className="flex items-center gap-2">
                {page.url.startsWith('/') && !page.url.includes('[') && !page.url.includes('(') && (
                  <a
                    href={page.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg border border-border text-muted hover:text-ink hover:bg-surface transition-colors"
                    title={`View ${page.name}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <Button variant="outline" size="sm" onClick={() => router.push(page.adminUrl)}>
                  <Edit className="w-3.5 h-3.5 mr-2" />
                  Edit
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
