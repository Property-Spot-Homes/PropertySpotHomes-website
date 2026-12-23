'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Building2,
  AlertTriangle,
  Star,
  Globe,
  EyeOff,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import type { Locality } from '@/lib/types';
import type { AdminDeveloperItem } from '@/lib/api/developers-admin';
import {
  createProject,
  updateProject,
  deleteProject,
  toggleProjectPublishedAction,
  type AdminProjectItem,
} from '@/lib/api/projects-admin';
import { getProjectReraWarning } from '@/lib/validations/insights-admin';
import type { ProjectStatusType } from '@/lib/utils/insights-ranking';
import { formatIndianPriceRange } from '@/lib/utils/format-indian';
import { slugify } from '@/lib/utils/media-naming';

interface ProjectsTableProps {
  initialProjects: AdminProjectItem[];
  projects?: AdminProjectItem[];
  onProjectsChange?: (next: AdminProjectItem[]) => void;
  developers: AdminDeveloperItem[];
  localities: Locality[];
  embedded?: boolean;
  onSwitchToDevelopers?: () => void;
}

const STATUS_BADGE: Record<ProjectStatusType, { label: string; dot: string; bg: string }> = {
  new_launch: { label: 'New Launch', dot: 'bg-emerald-500', bg: 'bg-emerald-50 text-emerald-700' },
  under_construction: { label: 'Under Construction', dot: 'bg-amber-500', bg: 'bg-amber-50 text-amber-700' },
  ready_to_move: { label: 'Ready to Move', dot: 'bg-blue-500', bg: 'bg-blue-50 text-blue-700' },
};

export function ProjectsTable({
  initialProjects,
  projects: controlledProjects,
  onProjectsChange,
  developers,
  localities,
  embedded = false,
  onSwitchToDevelopers,
}: ProjectsTableProps) {
  const { toast } = useToast();

  const [internalProjects, setInternalProjects] = useState<AdminProjectItem[]>(initialProjects);
  const projects = controlledProjects ?? internalProjects;
  const setProjects = (
    updater:
      | AdminProjectItem[]
      | ((prev: AdminProjectItem[]) => AdminProjectItem[])
  ) => {
    const next = typeof updater === 'function' ? updater(projects) : updater;
    if (onProjectsChange) {
      onProjectsChange(next);
    } else {
      setInternalProjects(next);
    }
  };
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProj, setEditingProj] = useState<AdminProjectItem | null>(null);
  const [deletingProj, setDeletingProj] = useState<AdminProjectItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [togglingPublishId, setTogglingPublishId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [developerId, setDeveloperId] = useState(developers[0]?.id || '');
  const [localityId, setLocalityId] = useState(localities[0]?.id || '');
  const [status, setStatus] = useState<ProjectStatusType>('under_construction');
  const [reraNo, setReraNo] = useState('');
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [possessionDate, setPossessionDate] = useState('');
  const [sortOrder, setSortOrder] = useState('100');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const liveReraWarning = getProjectReraWarning(status, reraNo);

  const filtered = projects.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.developer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.locality_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.rera_no || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openAddModal = () => {
    setEditingProj(null);
    setName('');
    setSlug('');
    setDeveloperId(developers[0]?.id || '');
    setLocalityId(localities[0]?.id || '');
    setStatus('under_construction');
    setReraNo('');
    setPriceMin('');
    setPriceMax('');
    setPossessionDate('');
    setSortOrder('100');
    setIsFeatured(false);
    setIsPublished(true);
    setIsModalOpen(true);
  };

  const openEditModal = (proj: AdminProjectItem) => {
    setEditingProj(proj);
    setName(proj.name);
    setSlug(proj.slug);
    setDeveloperId(proj.developer_id || developers[0]?.id || '');
    setLocalityId(proj.locality_id || localities[0]?.id || '');
    setStatus(proj.status);
    setReraNo(proj.rera_no || '');
    setPriceMin(proj.price_min !== null ? String(proj.price_min) : '');
    setPriceMax(proj.price_max !== null ? String(proj.price_max) : '');
    setPossessionDate(proj.possession_date || '');
    setSortOrder(String(proj.sort_order));
    setIsFeatured(proj.is_featured);
    setIsPublished(proj.is_published);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = {
      name: name.trim(),
      slug: slug.trim() || slugify(name),
      developer_id: developerId,
      locality_id: localityId,
      status,
      rera_no: reraNo.trim() || null,
      price_min: priceMin.trim() ? Number(priceMin) : null,
      price_max: priceMax.trim() ? Number(priceMax) : null,
      possession_date: possessionDate.trim() || null,
      sort_order: Number(sortOrder) || 100,
      is_featured: isFeatured,
      is_published: isPublished,
    };

    try {
      if (editingProj) {
        const res = await updateProject(editingProj.id, payload);
        if (res.success && res.data) {
          setProjects((prev) => prev.map((p) => (p.id === editingProj.id ? res.data! : p)));
          setIsModalOpen(false);
          toast({
            title: res.warning ? 'Saved with RERA reminder' : 'Project updated',
            description: res.warning || `"${res.data.name}" saved.`,
            type: res.warning ? 'warning' : 'success',
          });
        } else {
          toast({ title: 'Validation / Save error', description: res.error || 'Failed to update project.', type: 'error' });
        }
      } else {
        const res = await createProject(payload);
        if (res.success && res.data) {
          setProjects((prev) => [res.data!, ...prev]);
          setIsModalOpen(false);
          toast({
            title: res.warning ? 'Created with RERA reminder' : 'Project created',
            description: res.warning || `"${res.data.name}" added.`,
            type: res.warning ? 'warning' : 'success',
          });
        } else {
          toast({ title: 'Validation / Save error', description: res.error || 'Failed to create project.', type: 'error' });
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePublished = async (proj: AdminProjectItem) => {
    setTogglingPublishId(proj.id);
    try {
      const nextPublished = !proj.is_published;
      const res = await toggleProjectPublishedAction(proj.id, nextPublished);
      if (res.success) {
        setProjects((prev) =>
          prev.map((p) => (p.id === proj.id ? { ...p, is_published: nextPublished } : p))
        );
        toast({
          title: nextPublished ? 'Project published' : 'Project moved to draft',
          description: `"${proj.name}" is now ${nextPublished ? 'live on public pages' : 'hidden from public pages'}.`,
          type: 'success',
        });
      } else {
        toast({
          title: 'Failed to update visibility',
          description: res.error || 'Could not update publish status.',
          type: 'error',
        });
      }
    } finally {
      setTogglingPublishId(null);
    }
  };

  const handleDelete = async () => {
    if (!deletingProj) return;
    setIsSubmitting(true);
    setDeleteError(null);
    try {
      const res = await deleteProject(deletingProj.id);
      if (res.success) {
        setProjects((prev) => prev.filter((p) => p.id !== deletingProj.id));
        toast({ title: 'Project deleted', description: `"${deletingProj.name}" removed.`, type: 'success' });
        setDeletingProj(null);
      } else {
        const msg = res.error || 'Could not delete project.';
        setDeleteError(msg);
        toast({ title: 'Delete blocked', description: msg, type: 'error' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {embedded ? (
          <p className="text-sm text-body">
            Manage residential projects, RERA details, and link them to listings and developers.
          </p>
        ) : (
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-ink">Projects</h1>
            <p className="text-sm text-body mt-1">
              Manage residential projects, RERA details, and link them to listings and developers.
            </p>
          </div>
        )}
        {developers.length === 0 ? (
          <Button variant="primary" size="md" disabled>
            <Plus className="w-4 h-4 mr-1.5" />
            Add Project
          </Button>
        ) : (
          <Link href="/admin/projects/new">
            <Button variant="primary" size="md">
              <Plus className="w-4 h-4 mr-1.5" />
              Add Project
            </Button>
          </Link>
        )}
      </div>

      {developers.length === 0 ? (
        <div className="rounded-xl bg-warning-light border border-warning/30 p-4 text-sm text-warning font-medium flex flex-wrap items-center justify-between gap-3">
          <span>Add at least one developer first before creating a project.</span>
          {onSwitchToDevelopers ? (
            <Button type="button" variant="outline" size="sm" onClick={onSwitchToDevelopers}>
              Go to Developers tab
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="bg-white rounded-xl border border-border p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search projects, developers, localities, or RERA..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-10 pl-10 pr-4 rounded-lg border border-border bg-surface text-sm text-ink focus:outline-none focus:border-brand-orange"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {[
            { key: 'all', label: 'All' },
            { key: 'new_launch', label: 'New Launch' },
            { key: 'under_construction', label: 'Under Construction' },
            { key: 'ready_to_move', label: 'Ready to Move' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                statusFilter === tab.key
                  ? 'bg-ink text-white'
                  : 'bg-surface text-body border border-border hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-border overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface border-b border-border text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Project</th>
                <th className="px-5 py-3.5 font-semibold">Developer &amp; Locality</th>
                <th className="px-5 py-3.5 font-semibold">Status &amp; RERA</th>
                <th className="px-5 py-3.5 font-semibold">Manual Price Range</th>
                <th className="px-5 py-3.5 font-semibold">Visibility</th>
                <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-muted">
                    <Building2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="font-semibold text-ink">No projects found</p>
                    <p className="text-xs mt-1">Add a project to feature it in Price Insights.</p>
                  </td>
                </tr>
              ) : (
                filtered.map((proj) => {
                  const badge = STATUS_BADGE[proj.status] ?? STATUS_BADGE.under_construction;
                  return (
                    <tr key={proj.id} className="hover:bg-surface/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-ink">{proj.name}</p>
                          {proj.is_featured ? (
                            <Star className="w-3.5 h-3.5 text-brand-orange fill-brand-orange shrink-0" aria-label="Featured" />
                          ) : null}
                        </div>
                        <p className="text-xs text-muted">
                          Sort #{proj.sort_order} · {proj.linked_listing_count} configuration
                          {proj.linked_listing_count === 1 ? '' : 's'}
                          {proj.archived_config_count > 0 ? (
                            <span className="ml-1.5 inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              {proj.archived_config_count} archived
                            </span>
                          ) : null}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-ink">{proj.developer_name}</p>
                        <p className="text-xs text-body">{proj.locality_name}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.bg}`}>
                          <span className={`w-2 h-2 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                        <p className="text-[11px] text-muted mt-1">
                          {proj.rera_no ? `RERA: ${proj.rera_no}` : 'No RERA entered'}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-ink">
                        {formatIndianPriceRange(proj.price_min, proj.price_max)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleTogglePublished(proj)}
                            disabled={togglingPublishId === proj.id}
                            title={proj.is_published ? 'Click to unpublish (move to draft)' : 'Click to publish'}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
                              proj.is_published
                                ? 'bg-success-light text-success hover:bg-emerald-100'
                                : 'bg-gray-100 text-body hover:bg-gray-200'
                            }`}
                          >
                            {togglingPublishId === proj.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : proj.is_published ? (
                              <Globe className="w-3 h-3" />
                            ) : (
                              <EyeOff className="w-3 h-3" />
                            )}
                            <span>{proj.is_published ? 'Published' : `Draft (Step ${proj.wizard_step}/4)`}</span>
                          </button>
                          {proj.is_sample ? (
                            <span className="inline-flex items-center rounded-full bg-warning-light text-warning px-2 py-0.5 text-[10px] font-bold uppercase">
                              Sample
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/admin/projects/${proj.id}`}
                            className="p-2 text-body hover:text-ink rounded-lg hover:bg-surface"
                            aria-label={`Edit ${proj.name}`}
                            title="Open 4-step Project Wizard"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setDeletingProj(proj);
                            }}
                            className="p-2 text-error hover:bg-error-light/60 rounded-lg"
                            aria-label={`Delete ${proj.name}`}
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
        title={editingProj ? `Edit ${editingProj.name}` : 'Add Project'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Project Name"
            value={name}
            onChange={(e) => {
              const val = e.target.value;
              setName(val);
              if (!editingProj) setSlug(slugify(val));
            }}
            required
          />
          <Input
            label="Slug"
            value={slug}
            onChange={(e) => setSlug(slugify(e.target.value))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Developer"
              value={developerId}
              onChange={(e) => setDeveloperId(e.target.value)}
              options={developers.map((d) => ({ label: d.name, value: d.id }))}
            />
            <Select
              label="Locality"
              value={localityId}
              onChange={(e) => setLocalityId(e.target.value)}
              options={localities.map((l) => ({ label: `${l.name} (${l.region})`, value: l.id }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Project Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatusType)}
              options={[
                { label: 'New Launch', value: 'new_launch' },
                { label: 'Under Construction', value: 'under_construction' },
                { label: 'Ready to Move', value: 'ready_to_move' },
              ]}
            />
            <Input
              label="RERA Number"
              placeholder="e.g. P99000048120"
              value={reraNo}
              onChange={(e) => setReraNo(e.target.value)}
            />
          </div>

          {liveReraWarning ? (
            <div className="flex items-start gap-2 rounded-lg bg-warning-light border border-warning/30 px-3 py-2 text-xs text-warning font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{liveReraWarning}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Manual Min Price (INR)"
              type="number"
              min={0}
              placeholder="e.g. 3600000"
              value={priceMin}
              onChange={(e) => setPriceMin(e.target.value)}
            />
            <Input
              label="Manual Max Price (INR)"
              type="number"
              min={0}
              placeholder="e.g. 6200000"
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Possession Date (Optional)"
              placeholder="e.g. Dec 2027"
              value={possessionDate}
              onChange={(e) => setPossessionDate(e.target.value)}
            />
            <Input
              label="Sort Order"
              type="number"
              min={0}
              max={9999}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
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
              <span>Featured Project</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {editingProj ? 'Save Changes' : 'Create Project'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingProj)}
        onClose={() => {
          setDeleteError(null);
          setDeletingProj(null);
        }}
        title="Delete Project"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl bg-error-light/50 border border-error/20 p-3.5 text-sm text-ink">
            <AlertTriangle className="w-5 h-5 text-error shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {deletingProj && deletingProj.linked_listing_count > 0
                  ? `Cannot delete "${deletingProj.name}" yet`
                  : `Delete "${deletingProj?.name}"?`}
              </p>
              <p className="text-xs text-body mt-1">
                {deletingProj && deletingProj.linked_listing_count > 0
                  ? `This project has ${deletingProj.linked_listing_count} linked configuration${
                      deletingProj.linked_listing_count === 1 ? '' : 's'
                    }. Delete or unlink those configurations in the project wizard first.`
                  : 'This action permanently deletes the project and cleans up any unreferenced media files.'}
              </p>
              {deleteError && (
                <p className="text-xs font-medium text-error mt-2">{deleteError}</p>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDeleteError(null);
                setDeletingProj(null);
              }}
            >
              Cancel
            </Button>
            {deletingProj && deletingProj.linked_listing_count > 0 ? (
              <Link href={`/admin/projects/${deletingProj.id}`}>
                <Button type="button" variant="primary">
                  Manage Configurations
                </Button>
              </Link>
            ) : (
              <Button
                type="button"
                variant="primary"
                className="bg-error hover:bg-red-700 shadow-none"
                isLoading={isSubmitting}
                onClick={handleDelete}
              >
                Confirm Delete
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
