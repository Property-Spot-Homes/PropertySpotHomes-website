'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Save, Loader2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { getContactPageData, saveContactPageData } from '@/lib/api/cms-pages';
import { DEFAULT_CONTACT_PAGE_DATA, type ContactPageData } from '@/lib/types/cms-pages';

export default function AdminContactPageEditor() {
  const { toast } = useToast();
  const [data, setData] = useState<ContactPageData>(DEFAULT_CONTACT_PAGE_DATA);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getContactPageData()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleaned: ContactPageData = {
        ...data,
        roleOptions: data.roleOptions.map((r) => r.trim()).filter(Boolean),
      };
      const res = await saveContactPageData(cleaned);
      if (!res.success) {
        toast({ title: 'Save failed', description: res.error, type: 'error' });
        return;
      }
      toast({
        title: 'Contact page updated',
        description: 'Live /contact page now reflects your changes.',
        type: 'success',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center text-muted gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading Contact page settings...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/pages"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Pages
          </Link>
          <h1 className="text-2xl font-bold text-ink">Edit Contact Us Page</h1>
          <p className="text-sm text-body mt-0.5">
            Customize hero copy, office details, Google Map embed, and contact form options.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/contact"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-white text-xs font-semibold text-ink hover:bg-surface"
          >
            View Live <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Save Changes
          </Button>
        </div>
      </div>

      <Card hoverEffect={false} className="p-6 space-y-4">
        <h2 className="text-base font-bold text-ink border-b border-border pb-2">Hero Banner</h2>
        <Input
          label="Hero Heading"
          value={data.heroTitle}
          onChange={(e) => setData({ ...data, heroTitle: e.target.value })}
          required
        />
        <Textarea
          label="Hero Subtitle"
          rows={3}
          value={data.heroSubtitle}
          onChange={(e) => setData({ ...data, heroSubtitle: e.target.value })}
          required
        />
      </Card>

      <Card hoverEffect={false} className="p-6 space-y-4">
        <h2 className="text-base font-bold text-ink border-b border-border pb-2">
          Contact Details & Map
        </h2>
        <Input
          label="Section Heading"
          value={data.infoHeading}
          onChange={(e) => setData({ ...data, infoHeading: e.target.value })}
          required
        />
        <Textarea
          label="Office Address"
          rows={3}
          value={data.officeAddress}
          onChange={(e) => setData({ ...data, officeAddress: e.target.value })}
          required
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Phone / WhatsApp Number"
            value={data.contactPhone}
            onChange={(e) => setData({ ...data, contactPhone: e.target.value })}
            required
          />
          <Input
            label="Contact Email"
            value={data.contactEmail}
            onChange={(e) => setData({ ...data, contactEmail: e.target.value })}
            required
          />
        </div>
        <Input
          label="Business Hours"
          value={data.businessHours}
          onChange={(e) => setData({ ...data, businessHours: e.target.value })}
          required
        />
        <Input
          label="Google Maps Embed URL (iframe src)"
          value={data.mapEmbedUrl}
          onChange={(e) => setData({ ...data, mapEmbedUrl: e.target.value })}
          required
        />
      </Card>

      <Card hoverEffect={false} className="p-6 space-y-4">
        <h2 className="text-base font-bold text-ink border-b border-border pb-2">
          Inquiry Form Settings
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Form Heading"
            value={data.formHeading}
            onChange={(e) => setData({ ...data, formHeading: e.target.value })}
            required
          />
          <Input
            label="Submit Button Label"
            value={data.submitButtonText}
            onChange={(e) => setData({ ...data, submitButtonText: e.target.value })}
            required
          />
        </div>
        <Input
          label="Form Subtitle"
          value={data.formSubtitle}
          onChange={(e) => setData({ ...data, formSubtitle: e.target.value })}
          required
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Success Title"
            value={data.successTitle}
            onChange={(e) => setData({ ...data, successTitle: e.target.value })}
            required
          />
          <Input
            label="Success Message"
            value={data.successMessage}
            onChange={(e) => setData({ ...data, successMessage: e.target.value })}
            required
          />
        </div>

        <div className="pt-2 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-ink">Inquiry Role Dropdown Options</label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setData({ ...data, roleOptions: [...data.roleOptions, ''] })}
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Add Option
            </Button>
          </div>
          {data.roleOptions.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <Input
                value={opt}
                onChange={(e) => {
                  const next = [...data.roleOptions];
                  next[idx] = e.target.value;
                  setData({ ...data, roleOptions: next });
                }}
                placeholder="e.g. Buyer looking for a property"
              />
              <button
                type="button"
                onClick={() =>
                  setData({
                    ...data,
                    roleOptions: data.roleOptions.filter((_, i) => i !== idx),
                  })
                }
                className="p-2 text-error hover:bg-error/10 rounded-lg"
                aria-label="Remove option"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </Card>
    </form>
  );
}
