'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText, Edit, Globe, ExternalLink, Bot } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { getGlobalSettings, updateSettings } from '@/lib/api/global-settings';
import { isPublicAiChatbotEnabled } from '@/lib/utils/ai-visibility';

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
  const { toast } = useToast();
  const [chatbotEnabled, setChatbotEnabled] = useState(false);
  const [loadingToggle, setLoadingToggle] = useState(true);
  const [savingToggle, setSavingToggle] = useState(false);

  useEffect(() => {
    let active = true;
    getGlobalSettings()
      .then((settings) => {
        if (!active) return;
        setChatbotEnabled(isPublicAiChatbotEnabled(settings));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingToggle(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleChatbot = async () => {
    if (savingToggle || loadingToggle) return;
    const nextValue = !chatbotEnabled;
    setSavingToggle(true);
    const { error } = await updateSettings({
      ai_chatbot_enabled: nextValue ? 'true' : 'false',
    });
    setSavingToggle(false);

    if (error) {
      toast({
        title: 'Update Failed',
        description: error,
        type: 'error',
      });
      return;
    }

    setChatbotEnabled(nextValue);
    toast({
      title: nextValue ? 'User AI Bot Enabled' : 'User AI Bot Hidden',
      description: nextValue
        ? 'The AI Assistant widget is now visible on public and buyer pages.'
        : 'The AI Assistant widget is now hidden from public and buyer pages.',
      type: 'success',
    });
    router.refresh();
  };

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

      {/* User-Side AI Chatbot Visibility Control */}
      <Card hoverEffect={false} className="p-5 border-border bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-brand-orange/10 text-brand-orange shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-ink">User Website AI Chatbot</h2>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    chatbotEnabled
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {loadingToggle ? 'Checking...' : chatbotEnabled ? 'Visible to Users' : 'Hidden from Users'}
                </span>
              </div>
              <p className="text-xs text-body mt-1">
                Show or hide the floating AI chatbot across public pages and the buyer dashboard. (Admin AI Copilot stays enabled here in Admin.)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push('/admin/site-settings')}
            >
              Greeting Settings
            </Button>
            <button
              type="button"
              role="switch"
              aria-checked={chatbotEnabled}
              aria-label="Toggle AI chatbot visibility on user-facing pages"
              disabled={loadingToggle || savingToggle}
              onClick={handleToggleChatbot}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-orange/30 disabled:opacity-50 ${
                chatbotEnabled ? 'bg-brand-orange' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  chatbotEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </Card>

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
