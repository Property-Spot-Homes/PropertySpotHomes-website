'use client';

import React, { useState, useEffect } from 'react';
import { Settings, Save, Layout, MessageSquare, HelpCircle, Link as LinkIcon, Eye, EyeOff, Plus, Trash2, Building, Edit } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { getFooterCompanyLinks, saveFooterCompanyLinks, FooterCompanyLink } from '@/lib/api/site-settings';
import { getGlobalSettings, updateSettings, GlobalSettings } from '@/lib/api/global-settings';
import { getFaqs, upsertFaq, deleteFaq, FaqItem } from '@/lib/api/faqs';
import { FAQ_CATEGORIES, resolveFaqCategory } from '@/lib/utils/faq-categories';

export default function SiteSettingsPage() {
  const { toast } = useToast();
  const [footerLinks, setFooterLinks] = useState<FooterCompanyLink[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [settings, setSettings] = useState<GlobalSettings>({
    contact_phone: '+917219765947',
    contact_email: 'official@propertyspothomes.com',
    support_email: 'support@propertyspothomes.com',
    whatsapp_number: '+917219765947',
    office_address: "Property Spot Homes Private Limited, Shop 12/13, 2nd Floor, The Midtown, Virar Nalasopara Link Road, Near St. Anne's High School, Sri Prastha Complex, Nalasopara West, Palghar - 401203",
    business_hours: 'Mon–Sun: 10:30 AM – 7:30 PM',
    copyright_text: '© 2026 Property Spot Homes. All rights reserved.',
    ai_greeting: 'Hi! I am your Property Spot assistant. How can I help you find your dream home?',
    ai_chatbot_enabled: 'false',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // FAQ Modal states
  const [isFaqModalOpen, setIsFaqModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<FaqItem | null>(null);
  const [faqForm, setFaqForm] = useState({
    question: '',
    answer: '',
    category: 'About Property Spot' as string,
    sort_order: 1,
    is_visible: true,
  });
  const [isSavingFaq, setIsSavingFaq] = useState(false);

  const reloadFaqs = async () => {
    const freshFaqs = await getFaqs();
    setFaqs(freshFaqs);
  };

  useEffect(() => {
    async function loadSettings() {
      setIsLoading(true);
      try {
        const [links, globalData, faqData] = await Promise.all([
          getFooterCompanyLinks(),
          getGlobalSettings(),
          getFaqs(),
        ]);
        setFooterLinks(links);
        setFaqs(faqData);
        if (Object.keys(globalData).length > 0) {
          setSettings((prev) => ({ ...prev, ...globalData }));
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadSettings();
  }, []);

  const openAddFaqModal = () => {
    setEditingFaq(null);
    setFaqForm({
      question: '',
      answer: '',
      category: 'About Property Spot',
      sort_order: faqs.length + 1,
      is_visible: true,
    });
    setIsFaqModalOpen(true);
  };

  const openEditFaqModal = (faq: FaqItem) => {
    setEditingFaq(faq);
    setFaqForm({
      question: faq.question,
      answer: faq.answer,
      category: resolveFaqCategory(faq),
      sort_order: faq.sort_order,
      is_visible: faq.is_visible,
    });
    setIsFaqModalOpen(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingFaq(true);
    const res = await upsertFaq({
      id: editingFaq?.id,
      ...faqForm,
    });
    setIsSavingFaq(false);

    if (res.success) {
      await reloadFaqs();
      setIsFaqModalOpen(false);
      toast({
        title: editingFaq ? 'FAQ Updated' : 'FAQ Added',
        description: 'Homepage FAQ saved to Supabase.',
        type: 'success',
      });
    } else {
      toast({
        title: 'Save Failed',
        description: res.error || 'Failed to save FAQ.',
        type: 'error',
      });
    }
  };

  const handleToggleFaqVisibility = async (faq: FaqItem) => {
    const nextVisible = !faq.is_visible;
    setFaqs((prev) => prev.map((f) => (f.id === faq.id ? { ...f, is_visible: nextVisible } : f)));
    const res = await upsertFaq({
      id: faq.id,
      question: faq.question,
      answer: faq.answer,
      sort_order: faq.sort_order,
      is_visible: nextVisible,
    });
    if (!res.success) {
      await reloadFaqs();
      toast({ title: 'Error', description: res.error || 'Could not update visibility.', type: 'error' });
    }
  };

  const handleDeleteFaq = async (id: string) => {
    const res = await deleteFaq(id);
    if (res.success) {
      setFaqs((prev) => prev.filter((f) => f.id !== id));
      toast({ title: 'FAQ Deleted', description: 'FAQ removed from homepage.', type: 'success' });
    } else {
      toast({ title: 'Delete Failed', description: res.error || 'Could not delete FAQ.', type: 'error' });
    }
  };

  const handleSettingChange = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleLinkChange = (index: number, field: keyof FooterCompanyLink, value: any) => {
    const updated = [...footerLinks];
    updated[index] = { ...updated[index], [field]: value };
    setFooterLinks(updated);
  };

  const handleAddLink = () => {
    setFooterLinks([
      ...footerLinks,
      {
        id: `temp_${Date.now()}`,
        label: 'New Link',
        url: '/',
        visible: true,
        sort_order: footerLinks.length + 1,
      },
    ]);
  };

  const handleRemoveLink = (index: number) => {
    setFooterLinks(footerLinks.filter((_, i) => i !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    setIsSaving(true);

    try {
      const [settingsRes, linksRes] = await Promise.all([
        updateSettings(settings),
        saveFooterCompanyLinks(footerLinks),
      ]);

      if (settingsRes.error) {
        toast({
          title: 'Settings Save Failed',
          description: settingsRes.error,
          type: 'error',
        });
      } else if (!linksRes.success) {
        toast({
          title: 'Footer Links Save Failed',
          description: linksRes.error || 'Failed to persist footer links.',
          type: 'error',
        });
      } else {
        toast({
          title: 'Settings Saved Successfully',
          description: 'Global business settings and footer links have been persisted to Supabase.',
          type: 'success',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Error Saving Settings',
        description: err.message || 'An unexpected error occurred.',
        type: 'error',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl pb-20">
      <div>
        <h1 className="text-2xl font-bold text-ink">Site Settings & Widgets</h1>
        <p className="text-body text-sm mt-1">Configure global business contact info, widgets, footer, and brand settings.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Card 1: Business Identity & Contact Info */}
        <Card hoverEffect={false} className="p-6">
          <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
            <Building className="w-5 h-5 text-brand-orange" />
            Business Coordinates & Contact Info
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Contact Phone Number"
              placeholder="+91 7219765947"
              value={settings.contact_phone || ''}
              onChange={(e) => handleSettingChange('contact_phone', e.target.value)}
            />
            <Input
              label="Primary Business Email"
              placeholder="official@propertyspothomes.com"
              type="email"
              value={settings.contact_email || ''}
              onChange={(e) => handleSettingChange('contact_email', e.target.value)}
            />
            <Input
              label="Customer Support Email"
              placeholder="support@propertyspothomes.com"
              type="email"
              value={settings.support_email || ''}
              onChange={(e) => handleSettingChange('support_email', e.target.value)}
            />
            <div className="sm:col-span-2">
              <Input
                label="Physical Office Address"
                placeholder="Property Spot Homes Private Limited, Shop 12/13, 2nd Floor, The Midtown..."
                value={settings.office_address || ''}
                onChange={(e) => handleSettingChange('office_address', e.target.value)}
              />
              <p className="text-xs text-body mt-1 text-gray-500">
                This address will sync across the Contact Page, Footer Reach Us column, and legal notices.
              </p>
            </div>
            <div className="sm:col-span-2">
              <Input
                label="Business Hours"
                placeholder="Mon–Sat: 10:00 AM – 7:00 PM"
                value={settings.business_hours || ''}
                onChange={(e) => handleSettingChange('business_hours', e.target.value)}
              />
            </div>
          </div>
        </Card>

        {/* Card 2: Floating Widgets & AI Chat */}
        <Card hoverEffect={false} className="p-6">
          <h2 className="text-lg font-bold text-ink mb-4 flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-brand-orange" />
            Floating Widgets (WhatsApp &amp; AI Chat)
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface p-4">
              <div>
                <p className="text-sm font-semibold text-ink">Show AI Chatbot on User-Facing Website</p>
                <p className="text-xs text-body mt-0.5">
                  Toggle visibility of the floating AI assistant on public pages and buyer dashboard. (Admin AI Copilot remains enabled.)
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.ai_chatbot_enabled === 'true'}
                aria-label="Toggle AI Chatbot visibility"
                onClick={() =>
                  handleSettingChange(
                    'ai_chatbot_enabled',
                    settings.ai_chatbot_enabled === 'true' ? 'false' : 'true'
                  )
                }
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-orange/30 ${
                  settings.ai_chatbot_enabled === 'true' ? 'bg-brand-orange' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    settings.ai_chatbot_enabled === 'true' ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <Input
              label="WhatsApp Helpline Number"
              placeholder="e.g. +917219765947"
              value={settings.whatsapp_number || ''}
              onChange={(e) => handleSettingChange('whatsapp_number', e.target.value)}
            />
            <Textarea
              label="AI Bot Greeting Message"
              placeholder="Enter the welcome message for the chat bot"
              value={settings.ai_greeting || ''}
              onChange={(e) => handleSettingChange('ai_greeting', e.target.value)}
              rows={2}
            />
          </div>
        </Card>

        {/* Card 3: Footer Settings & Company Links */}
        <Card hoverEffect={false} className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Layout className="w-5 h-5 text-brand-orange" />
              Footer & Legal Settings
            </h2>
            <Button variant="outline" size="sm" type="button" onClick={handleAddLink}>
              <Plus className="w-4 h-4 mr-1" /> Add Link
            </Button>
          </div>
          <div className="space-y-4">
            <Input
              label="Copyright Notice Text"
              value={settings.copyright_text || ''}
              onChange={(e) => handleSettingChange('copyright_text', e.target.value)}
            />

            <div className="mt-8">
              <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-3">
                <LinkIcon className="w-4 h-4 text-brand-orange" />
                Company Links Menu
              </h3>
              <p className="text-sm text-body mb-4">Manage, rename, or toggle visibility for links displayed in the public footer &quot;Company&quot; column.</p>

              <div className="space-y-3">
                {footerLinks.map((link, idx) => (
                  <div key={link.id || idx} className="flex items-center gap-3 bg-surface p-3 rounded-lg border border-border">
                    <button
                      type="button"
                      onClick={() => handleLinkChange(idx, 'visible', !link.visible)}
                      className={`p-2 rounded-md transition-colors ${link.visible ? 'text-green-600 bg-green-100' : 'text-gray-400 bg-gray-100 hover:text-gray-600'}`}
                      title={link.visible ? "Hide Link" : "Show Link"}
                    >
                      {link.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>

                    <div className="flex-1 grid grid-cols-2 gap-3">
                      <Input
                        value={link.label}
                        onChange={(e) => handleLinkChange(idx, 'label', e.target.value)}
                        placeholder="Link Title"
                        className={!link.visible ? 'opacity-50' : ''}
                      />
                      <Input
                        value={link.url}
                        onChange={(e) => handleLinkChange(idx, 'url', e.target.value)}
                        placeholder="URL Route"
                        className={!link.visible ? 'opacity-50' : ''}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveLink(idx)}
                      className="p-2 text-error hover:bg-error/10 rounded-md"
                      title="Remove Link"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Card 4: FAQs Management */}
        <Card hoverEffect={false} className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-brand-orange" />
                Homepage FAQs (Supabase Powered)
              </h2>
              <p className="text-xs text-body mt-1">
                {faqs.filter((f) => f.is_visible).length} visible of {faqs.length} total FAQs displayed on the homepage.
              </p>
            </div>
            <Button variant="outline" size="sm" type="button" onClick={openAddFaqModal}>
              <Plus className="w-4 h-4 mr-1" /> Add FAQ
            </Button>
          </div>

          <div className="space-y-3">
            {faqs.length === 0 ? (
              <div className="p-6 text-center bg-surface rounded-lg border border-border text-sm text-muted">
                No FAQs added yet. Click &quot;Add FAQ&quot; to create one.
              </div>
            ) : (
              faqs.map((faq) => (
                <div key={faq.id} className="flex items-start justify-between gap-3 bg-surface p-4 rounded-lg border border-border">
                  <button
                    type="button"
                    onClick={() => handleToggleFaqVisibility(faq)}
                    className={`p-2 rounded-md shrink-0 transition-colors ${
                      faq.is_visible
                        ? 'text-green-600 bg-green-100'
                        : 'text-gray-400 bg-gray-100 hover:text-gray-600'
                    }`}
                    title={faq.is_visible ? 'Hide FAQ' : 'Show FAQ'}
                  >
                    {faq.is_visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>

                  <div className={`flex-1 min-w-0 ${!faq.is_visible ? 'opacity-50' : ''}`}>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-brand-orange bg-brand-orange/10 px-2 py-0.5 rounded">
                        #{faq.sort_order}
                      </span>
                      <span className="text-[11px] font-semibold text-brand-purple bg-brand-purple/10 px-2 py-0.5 rounded">
                        {resolveFaqCategory(faq)}
                      </span>
                      <p className="font-semibold text-sm text-ink truncate">{faq.question}</p>
                    </div>
                    <p className="text-xs text-body mt-1 line-clamp-2">{faq.answer}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditFaqModal(faq)}
                      className="p-2 text-muted hover:text-brand-orange hover:bg-brand-orange/10 rounded-md"
                      title="Edit FAQ"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFaq(faq.id)}
                      className="p-2 text-error hover:bg-error/10 rounded-md"
                      title="Delete FAQ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Submit Bar */}
        <div className="flex justify-end pt-4 sticky bottom-4 z-10">
          <div className="bg-white p-3 rounded-xl shadow-lg border border-border">
            <Button variant="primary" type="submit" disabled={isSaving || isLoading}>
              <Save className="w-4 h-4 mr-2" />
              {isSaving ? 'Saving to Database...' : 'Save All Settings'}
            </Button>
          </div>
        </div>
      </form>

      {/* FAQ Add/Edit Modal */}
      <Modal
        isOpen={isFaqModalOpen}
        onClose={() => !isSavingFaq && setIsFaqModalOpen(false)}
        title={editingFaq ? 'Edit FAQ' : 'Add New FAQ'}
      >
        <form onSubmit={handleSaveFaq} className="space-y-4">
          <Input
            label="Question"
            placeholder="e.g. How do I schedule a property visit?"
            value={faqForm.question}
            onChange={(e) => setFaqForm({ ...faqForm, question: e.target.value })}
            required
          />
          <Textarea
            label="Answer"
            placeholder="Provide a clear, helpful answer..."
            rows={4}
            value={faqForm.answer}
            onChange={(e) => setFaqForm({ ...faqForm, answer: e.target.value })}
            required
          />
          <div className="space-y-1.5">
            <label htmlFor="admin-faq-category" className="block text-sm font-semibold text-ink">
              Category
            </label>
            <select
              id="admin-faq-category"
              value={faqForm.category}
              onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })}
              className="w-full h-11 px-3 rounded-lg border border-border bg-white text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange"
            >
              {FAQ_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4 items-center">
            <Input
              label="Sort Order"
              type="number"
              value={faqForm.sort_order}
              onChange={(e) => setFaqForm({ ...faqForm, sort_order: Number(e.target.value) })}
            />
            <label className="flex items-center gap-2 pt-5 text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={faqForm.is_visible}
                onChange={(e) => setFaqForm({ ...faqForm, is_visible: e.target.checked })}
                className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange/20"
              />
              Visible on Homepage
            </label>
          </div>
          <div className="flex justify-end gap-3 pt-3">
            <Button
              variant="outline"
              type="button"
              onClick={() => setIsFaqModalOpen(false)}
              disabled={isSavingFaq}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSavingFaq}>
              {editingFaq ? 'Save FAQ Changes' : 'Add FAQ'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
