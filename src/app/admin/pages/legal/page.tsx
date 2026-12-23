'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Save, Loader2, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { getLegalPageData, saveLegalPageData } from '@/lib/api/cms-pages';
import {
  DEFAULT_LEGAL_PAGES,
  type LegalPageData,
  type LegalPageSlug,
} from '@/lib/types/cms-pages';

const LEGAL_TABS: { slug: LegalPageSlug; label: string }[] = [
  { slug: 'privacy-policy', label: 'Privacy Policy' },
  { slug: 'terms', label: 'Terms of Service' },
  { slug: 'disclaimer', label: 'Legal Disclaimer' },
  { slug: 'cookie-policy', label: 'Cookie Policy' },
];

function isValidLegalSlug(val: string | null): val is LegalPageSlug {
  return LEGAL_TABS.some((t) => t.slug === val);
}

function AdminLegalPagesEditorInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const paramSlug = searchParams.get('page');
  const activeSlug: LegalPageSlug = isValidLegalSlug(paramSlug) ? paramSlug : 'privacy-policy';

  const [data, setData] = useState<LegalPageData>(DEFAULT_LEGAL_PAGES[activeSlug]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getLegalPageData(activeSlug)
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeSlug]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleaned: LegalPageData = {
        ...data,
        slug: activeSlug,
        sections: data.sections
          .map((s) => ({
            ...s,
            heading: s.heading.trim(),
            body: s.body.trim(),
          }))
          .filter((s) => s.heading || s.body),
      };
      const res = await saveLegalPageData(activeSlug, cleaned);
      if (!res.success) {
        toast({ title: 'Save failed', description: res.error, type: 'error' });
        return;
      }
      toast({
        title: `${cleaned.title} updated`,
        description: `Live /${activeSlug} page has been updated.`,
        type: 'success',
      });
    } finally {
      setSaving(false);
    }
  };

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
          <h1 className="text-2xl font-bold text-ink">Legal Pages Editor</h1>
          <p className="text-sm text-body mt-0.5">
            Edit Privacy Policy, Terms of Service, Legal Disclaimer, and Cookie Policy directly.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`/${activeSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-white text-xs font-semibold text-ink hover:bg-surface"
          >
            View Live <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Button type="submit" variant="primary" disabled={saving || loading}>
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Publish Changes
          </Button>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap gap-2">
        {LEGAL_TABS.map((tab) => (
          <button
            key={tab.slug}
            type="button"
            onClick={() => router.replace(`/admin/pages/legal?page=${tab.slug}`)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-colors border ${
              activeSlug === tab.slug
                ? 'bg-gradient-brand text-white border-transparent shadow-sm'
                : 'bg-white text-ink border-border hover:bg-surface'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center text-muted gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading {activeSlug}...
        </div>
      ) : (
        <>
          <Card hoverEffect={false} className="p-6 space-y-4">
            <h2 className="text-base font-bold text-ink border-b border-border pb-2">
              Page Header & Status
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Page Title"
                value={data.title}
                onChange={(e) => setData({ ...data, title: e.target.value })}
                required
              />
              <Input
                label="Last Updated Label"
                value={data.lastUpdated}
                onChange={(e) => setData({ ...data, lastUpdated: e.target.value })}
                placeholder="e.g. December 2026"
                required
              />
              <div>
                <label className="block text-sm font-medium text-ink mb-1.5">Status</label>
                <select
                  value={data.status}
                  onChange={(e) =>
                    setData({ ...data, status: e.target.value as 'Published' | 'Draft' })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-border bg-white text-sm text-ink focus:outline-none focus:border-brand-orange"
                >
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
            </div>
            <Textarea
              label="Introductory Paragraph"
              rows={3}
              value={data.intro}
              onChange={(e) => setData({ ...data, intro: e.target.value })}
              required
            />
          </Card>

          <Card hoverEffect={false} className="p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <div>
                <h2 className="text-base font-bold text-ink">Policy Sections</h2>
                <p className="text-xs text-muted">
                  Lines starting with <code className="bg-surface px-1 rounded">- </code> render as bullet points.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setData({
                    ...data,
                    sections: [
                      ...data.sections,
                      { id: `sec-${Date.now()}`, heading: '', body: '' },
                    ],
                  })
                }
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Section
              </Button>
            </div>

            <div className="space-y-4">
              {data.sections.map((section, idx) => (
                <div key={section.id} className="p-4 rounded-xl border border-border bg-surface/50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-muted uppercase">
                      Section #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setData({
                          ...data,
                          sections: data.sections.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1 text-error hover:bg-error/10 rounded"
                      aria-label="Remove section"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <Input
                    label="Section Heading"
                    value={section.heading}
                    onChange={(e) => {
                      const next = [...data.sections];
                      next[idx] = { ...next[idx], heading: e.target.value };
                      setData({ ...data, sections: next });
                    }}
                  />
                  <Textarea
                    label="Section Body"
                    rows={5}
                    value={section.body}
                    onChange={(e) => {
                      const next = [...data.sections];
                      next[idx] = { ...next[idx], body: e.target.value };
                      setData({ ...data, sections: next });
                    }}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card hoverEffect={false} className="p-6 space-y-4">
            <h2 className="text-base font-bold text-ink border-b border-border pb-2">SEO Metadata</h2>
            <Input
              label="Meta Title"
              value={data.metaTitle}
              onChange={(e) => setData({ ...data, metaTitle: e.target.value })}
            />
            <Textarea
              label="Meta Description"
              rows={2}
              value={data.metaDescription}
              onChange={(e) => setData({ ...data, metaDescription: e.target.value })}
            />
          </Card>
        </>
      )}
    </form>
  );
}

export default function AdminLegalPagesEditor() {
  return (
    <Suspense
      fallback={
        <div className="py-16 flex items-center justify-center text-muted gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> Loading legal editor...
        </div>
      }
    >
      <AdminLegalPagesEditorInner />
    </Suspense>
  );
}
