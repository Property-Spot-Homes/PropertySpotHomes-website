'use client';

import React, { useState, useRef } from 'react';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  HardHat,
  UploadCloud,
  Loader2,
  ExternalLink,
  AlertTriangle,
  Star,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import {
  createDeveloper,
  updateDeveloper,
  deleteDeveloper,
  type AdminDeveloperItem,
} from '@/lib/api/developers-admin';
import { uploadFileToR2 } from '@/lib/upload/client-upload';
import { slugify } from '@/lib/utils/media-naming';

interface DevelopersTableProps {
  initialDevelopers: AdminDeveloperItem[];
  developers?: AdminDeveloperItem[];
  onDevelopersChange?: (next: AdminDeveloperItem[]) => void;
  embedded?: boolean;
}

export function DevelopersTable({
  initialDevelopers,
  developers: controlledDevelopers,
  onDevelopersChange,
  embedded = false,
}: DevelopersTableProps) {
  const { toast } = useToast();

  const [internalDevelopers, setInternalDevelopers] = useState<AdminDeveloperItem[]>(initialDevelopers);
  const developers = controlledDevelopers ?? internalDevelopers;
  const setDevelopers = (
    updater:
      | AdminDeveloperItem[]
      | ((prev: AdminDeveloperItem[]) => AdminDeveloperItem[])
  ) => {
    const next = typeof updater === 'function' ? updater(developers) : updater;
    if (onDevelopersChange) {
      onDevelopersChange(next);
    } else {
      setInternalDevelopers(next);
    }
  };
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDev, setEditingDev] = useState<AdminDeveloperItem | null>(null);
  const [deletingDev, setDeletingDev] = useState<AdminDeveloperItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [establishedYear, setEstablishedYear] = useState<string>('');
  const [website, setWebsite] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = developers.filter((d) => {
    const matchesSearch =
      d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.slug.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'published' && d.is_published) ||
      (statusFilter === 'draft' && !d.is_published);
    return matchesSearch && matchesStatus;
  });

  const openAddModal = () => {
    setEditingDev(null);
    setName('');
    setSlug('');
    setLogoUrl('');
    setEstablishedYear('');
    setWebsite('');
    setIsFeatured(false);
    setIsPublished(true);
    setIsModalOpen(true);
  };

  const openEditModal = (dev: AdminDeveloperItem) => {
    setEditingDev(dev);
    setName(dev.name);
    setSlug(dev.slug);
    setLogoUrl(dev.logo_url || '');
    setEstablishedYear(dev.established_year ? String(dev.established_year) : '');
    setWebsite(dev.website || '');
    setIsFeatured(dev.is_featured);
    setIsPublished(dev.is_published);
    setIsModalOpen(true);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please choose a JPEG, PNG, WebP, or AVIF image.',
        type: 'error',
      });
      return;
    }

    setIsUploadingLogo(true);
    setUploadProgress(0);
    try {
      const result = await uploadFileToR2(file, {
        folder: 'developers',
        entityType: 'developer',
        mediaCategory: 'logo',
        slug: slugify(slug || name) || 'developer',
        onProgress: (pct) => setUploadProgress(pct),
      });
      setLogoUrl(result.publicUrl);
      toast({
        title: 'Logo uploaded',
        description: 'Developer logo uploaded to Cloudflare R2.',
        type: 'success',
      });
    } catch (err: unknown) {
      toast({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Failed to upload logo to R2.',
        type: 'error',
      });
    } finally {
      setIsUploadingLogo(false);
      setUploadProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = {
      name: name.trim(),
      slug: slug.trim() || slugify(name),
      logo_url: logoUrl.trim() || null,
      established_year: establishedYear.trim() ? Number(establishedYear) : null,
      website: website.trim() || null,
      is_featured: isFeatured,
      is_published: isPublished,
    };

    try {
      if (editingDev) {
        const res = await updateDeveloper(editingDev.id, payload);
        if (res.success && res.data) {
          setDevelopers((prev) => prev.map((d) => (d.id === editingDev.id ? res.data! : d)));
          setIsModalOpen(false);
          toast({ title: 'Developer updated', description: `"${res.data.name}" saved.`, type: 'success' });
        } else {
          toast({ title: 'Validation / Save error', description: res.error || 'Could not update developer.', type: 'error' });
        }
      } else {
        const res = await createDeveloper(payload);
        if (res.success && res.data) {
          setDevelopers((prev) => [...prev, res.data!].sort((a, b) => a.name.localeCompare(b.name)));
          setIsModalOpen(false);
          toast({ title: 'Developer created', description: `"${res.data.name}" added.`, type: 'success' });
        } else {
          toast({ title: 'Validation / Save error', description: res.error || 'Could not create developer.', type: 'error' });
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingDev) return;
    setIsSubmitting(true);
    try {
      const res = await deleteDeveloper(deletingDev.id);
      if (res.success) {
        setDevelopers((prev) => prev.filter((d) => d.id !== deletingDev.id));
        toast({ title: 'Developer deleted', description: `"${deletingDev.name}" removed.`, type: 'success' });
        setDeletingDev(null);
      } else {
        toast({ title: 'Cannot delete developer', description: res.error || 'Delete blocked.', type: 'error' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {embedded ? (
          <p className="text-sm text-body">
            Manage real-estate developers shown in the Price Insights section and linked to projects.
          </p>
        ) : (
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-ink">Developers</h1>
            <p className="text-sm text-body mt-1">
              Manage real-estate developers shown in the Price Insights section and linked to projects.
            </p>
          </div>
        )}
        <Button onClick={openAddModal} variant="primary" size="md">
          <Plus className="w-4 h-4 mr-1.5" />
          Add Developer
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-border p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search developers by name or slug..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-10 pr-4 rounded-lg border border-border bg-surface text-sm text-ink focus:outline-none focus:border-brand-orange"
          />
        </div>

        <div className="flex items-center gap-2">
          {(['all', 'published', 'draft'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                statusFilter === tab
                  ? 'bg-ink text-white'
                  : 'bg-surface text-body border border-border hover:text-ink'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-border overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface border-b border-border text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Developer</th>
                <th className="px-5 py-3.5 font-semibold">Established</th>
                <th className="px-5 py-3.5 font-semibold">Projects</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-muted">
                    <HardHat className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="font-semibold text-ink">No developers found</p>
                    <p className="text-xs mt-1">Create a developer to link projects and listings.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((dev) => {
                  const initials = dev.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || '')
                    .join('');
                  return (
                    <tr key={dev.id} className="hover:bg-surface/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl border border-border bg-surface flex items-center justify-center overflow-hidden shrink-0">
                            {dev.logo_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={dev.logo_url} alt={dev.name} className="w-full h-full object-contain p-1" />
                            ) : (
                              <span className="text-xs font-bold text-brand-purple">{initials}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-ink truncate">{dev.name}</p>
                              {dev.is_featured ? (
                                <Star className="w-3.5 h-3.5 text-brand-orange fill-brand-orange shrink-0" aria-label="Featured" />
                              ) : null}
                            </div>
                            <p className="text-xs text-muted truncate">/{dev.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-body">
                        {dev.established_year ? (
                          <span>
                            {dev.established_year}{' '}
                            <span className="text-xs text-muted">
                              ({dev.years_experience ?? 0} yrs)
                            </span>
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ink">
                        {dev.project_count}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              dev.is_published
                                ? 'bg-success-light text-success'
                                : 'bg-gray-100 text-body'
                            }`}
                          >
                            {dev.is_published ? 'Published' : 'Draft'}
                          </span>
                          {dev.is_sample ? (
                            <span className="inline-flex items-center rounded-full bg-warning-light text-warning px-2 py-0.5 text-[10px] font-bold uppercase">
                              Sample
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          {dev.website ? (
                            <a
                              href={dev.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 text-muted hover:text-ink rounded-lg hover:bg-surface"
                              aria-label={`Visit ${dev.name} website`}
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => openEditModal(dev)}
                            className="p-2 text-body hover:text-ink rounded-lg hover:bg-surface"
                            aria-label={`Edit ${dev.name}`}
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingDev(dev)}
                            className="p-2 text-error hover:bg-error-light/60 rounded-lg"
                            aria-label={`Delete ${dev.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingDev ? `Edit ${editingDev.name}` : 'Add Developer'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Developer Name"
            placeholder="e.g. Sunteck Realty"
            value={name}
            onChange={(e) => {
              const val = e.target.value;
              setName(val);
              if (!editingDev) setSlug(slugify(val));
            }}
            required
          />
          <Input
            label="Slug"
            placeholder="sunteck-realty"
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Established Year"
              type="number"
              min={1900}
              max={new Date().getUTCFullYear()}
              placeholder="e.g. 2000"
              value={establishedYear}
              onChange={(e) => setEstablishedYear(e.target.value)}
            />
            <Input
              label="Website (Optional)"
              type="url"
              placeholder="https://example.com"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          {/* R2 Logo Upload */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-ink uppercase tracking-wider">
              Developer Logo (Cloudflare R2)
            </label>
            <div className="flex items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploadingLogo}
                onClick={() => fileInputRef.current?.click()}
              >
                {isUploadingLogo ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                    Uploading {uploadProgress}%
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4 mr-1.5" />
                    Upload Logo
                  </>
                )}
              </Button>
              {logoUrl ? (
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoUrl}
                    alt="Logo preview"
                    className="w-10 h-10 rounded-lg border border-border object-contain bg-white p-1"
                  />
                  <button
                    type="button"
                    onClick={() => setLogoUrl('')}
                    className="text-xs text-error hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ) : null}
            </div>
            <Input
              placeholder="Or paste logo URL directly"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 rounded border-border text-brand-orange"
              />
              <span>Published</span>
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 rounded border-border text-brand-orange"
              />
              <span>Featured (tie-breaker)</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {editingDev ? 'Save Changes' : 'Create Developer'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingDev)}
        onClose={() => setDeletingDev(null)}
        title="Delete Developer"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-error-light/50 border border-error/20 p-3.5 text-sm text-ink">
            <AlertTriangle className="w-5 h-5 text-error shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Delete &ldquo;{deletingDev?.name}&rdquo;?
              </p>
              {deletingDev && deletingDev.project_count > 0 ? (
                <p className="text-xs text-error mt-1 font-medium">
                  This developer currently has {deletingDev.project_count} linked project
                  {deletingDev.project_count === 1 ? '' : 's'}. Deletion will be blocked until those projects are reassigned or deleted.
                </p>
              ) : (
                <p className="text-xs text-body mt-1">This action cannot be undone.</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setDeletingDev(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              className="bg-error hover:bg-red-700 shadow-none"
              isLoading={isSubmitting}
              onClick={handleDelete}
            >
              Confirm Delete
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
