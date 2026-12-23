'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Save, Loader2, Plus, Trash2, Info } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import {
  getLocalitySeoTemplates,
  saveLocalitySeoTemplates,
} from '@/lib/api/cms-pages';
import {
  DEFAULT_LOCALITY_SEO_TEMPLATES,
  type LocalitySeoTemplatesData,
} from '@/lib/types/cms-pages';

export default function AdminLocalitySeoPageEditor() {
  const { toast } = useToast();
  const [data, setData] = useState<LocalitySeoTemplatesData>(DEFAULT_LOCALITY_SEO_TEMPLATES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getLocalitySeoTemplates()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleaned: LocalitySeoTemplatesData = {
        ...data,
        faqs: data.faqs
          .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
          .filter((f) => f.question && f.answer),
      };
      const res = await saveLocalitySeoTemplates(cleaned);
      if (!res.success) {
        toast({ title: 'Save failed', description: res.error, type: 'error' });
        return;
      }
      toast({
        title: 'Locality SEO templates saved',
        description: 'All /properties-in-[slug] pages will use the updated copy.',
        type: 'success',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center text-muted gap-2">
        <Loader2 className="w-5 h-5 animate-spin" /> Loading Locality SEO templates...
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
          <h1 className="text-2xl font-bold text-ink">Locality SEO Pages Editor</h1>
          <p className="text-sm text-body mt-0.5">
            Edit SEO titles, hero headings, listing intros, and FAQs for all locality landing pages.
          </p>
        </div>

        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Save Templates
        </Button>
      </div>

      <div className="rounded-xl border border-brand-purple/20 bg-brand-purple/5 p-4 flex items-start gap-3 text-xs text-ink">
        <Info className="w-4 h-4 text-brand-purple shrink-0 mt-0.5" />
        <div>
          <strong>Supported dynamic tokens:</strong> Use{' '}
          <code className="px-1.5 py-0.5 bg-white rounded border border-border">{'{locality}'}</code>,{' '}
          <code className="px-1.5 py-0.5 bg-white rounded border border-border">{'{region}'}</code>, and{' '}
          <code className="px-1.5 py-0.5 bg-white rounded border border-border">{'{avgPrice}'}</code>{' '}
          anywhere below — they are automatically replaced per locality.
        </div>
      </div>

      <Card hoverEffect={false} className="p-6 space-y-4">
        <h2 className="text-base font-bold text-ink border-b border-border pb-2">SEO Metadata Templates</h2>
        <Input
          label="Meta Title Template"
          value={data.metaTitleTemplate}
          onChange={(e) => setData({ ...data, metaTitleTemplate: e.target.value })}
          required
        />
        <Textarea
          label="Meta Description Template"
          rows={3}
          value={data.metaDescriptionTemplate}
          onChange={(e) => setData({ ...data, metaDescriptionTemplate: e.target.value })}
          required
        />
      </Card>

      <Card hoverEffect={false} className="p-6 space-y-4">
        <h2 className="text-base font-bold text-ink border-b border-border pb-2">Hero & Page Copy</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Corridor Badge Template"
            value={data.corridorBadgeTemplate}
            onChange={(e) => setData({ ...data, corridorBadgeTemplate: e.target.value })}
            required
          />
          <Input
            label="Hero Title Template"
            value={data.heroTitleTemplate}
            onChange={(e) => setData({ ...data, heroTitleTemplate: e.target.value })}
            required
          />
        </div>
        <Input
          label="Listings Section Heading"
          value={data.listingsTitleTemplate}
          onChange={(e) => setData({ ...data, listingsTitleTemplate: e.target.value })}
          required
        />
        <Textarea
          label="Listings Section Subtitle"
          rows={2}
          value={data.listingsSubtitleTemplate}
          onChange={(e) => setData({ ...data, listingsSubtitleTemplate: e.target.value })}
          required
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Guides CTA Heading"
            value={data.blogHeadingTemplate}
            onChange={(e) => setData({ ...data, blogHeadingTemplate: e.target.value })}
            required
          />
          <Input
            label="Guides CTA Subtitle"
            value={data.blogSubtitleTemplate}
            onChange={(e) => setData({ ...data, blogSubtitleTemplate: e.target.value })}
            required
          />
        </div>
      </Card>

      <Card hoverEffect={false} className="p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h2 className="text-base font-bold text-ink">Locality FAQs</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setData({
                ...data,
                faqs: [...data.faqs, { question: '', answer: '' }],
              })
            }
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> Add FAQ
          </Button>
        </div>

        {data.faqs.length === 0 ? (
          <p className="text-xs text-muted">No FAQs configured. Click &quot;Add FAQ&quot; to add one.</p>
        ) : (
          <div className="space-y-4">
            {data.faqs.map((faq, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-border bg-surface/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted uppercase">FAQ #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setData({ ...data, faqs: data.faqs.filter((_, i) => i !== idx) })
                    }
                    className="p-1 text-error hover:bg-error/10 rounded"
                    aria-label="Remove FAQ"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <Input
                  label="Question"
                  value={faq.question}
                  onChange={(e) => {
                    const next = [...data.faqs];
                    next[idx] = { ...next[idx], question: e.target.value };
                    setData({ ...data, faqs: next });
                  }}
                />
                <Textarea
                  label="Answer"
                  rows={3}
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...data.faqs];
                    next[idx] = { ...next[idx], answer: e.target.value };
                    setData({ ...data, faqs: next });
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </Card>
    </form>
  );
}
