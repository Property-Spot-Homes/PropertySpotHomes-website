'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  MapPin,
  AlertTriangle,
  ExternalLink,
  UploadCloud,
  Loader2,
  Star,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  Compass,
} from 'lucide-react';
import { Locality, Region } from '@/lib/types';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import {
  createLocality,
  updateLocality,
  deleteLocality,
  markLocalityReviewed,
} from '@/lib/api/localities';
import { uploadFileToR2 } from '@/lib/upload/client-upload';
import { slugify } from '@/lib/validations/property';

interface LocalitiesTableProps {
  initialLocalities: Locality[];
}

export function LocalitiesTable({ initialLocalities }: LocalitiesTableProps) {
  const { toast } = useToast();

  const [localities, setLocalities] = useState<Locality[]>(initialLocalities);
  const [searchTerm, setSearchTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [onlyNeedsReview, setOnlyNeedsReview] = useState(false);

  // Modal states
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingLocality, setEditingLocality] = useState<Locality | null>(null);
  const [deletingLocality, setDeletingLocality] = useState<Locality | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form states for Add/Edit
  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [formParentArea, setFormParentArea] = useState('');
  const [formRegion, setFormRegion] = useState<Region>('Vasai-Virar');
  const [formDescription, setFormDescription] = useState('');
  const [formAvgPrice, setFormAvgPrice] = useState<number | string>(5000);
  const [formCoverImage, setFormCoverImage] = useState('');
  const [formListingCount, setFormListingCount] = useState<number | string>(0);
  const [formFeaturedHomepage, setFormFeaturedHomepage] = useState(false);
  const [formCenterLat, setFormCenterLat] = useState<string>('');
  const [formCenterLng, setFormCenterLng] = useState<string>('');
  const [formShowInInsights, setFormShowInInsights] = useState(true);
  const [formInsightsSortOrder, setFormInsightsSortOrder] = useState<number | string>(100);
  const [formSeoTitle, setFormSeoTitle] = useState('');
  const [formSeoDescription, setFormSeoDescription] = useState('');
  const [formNeedsReview, setFormNeedsReview] = useState(false);

  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const needsReviewCount = localities.filter((l) => l.needs_review).length;

  const isSlugLockedForEdit =
    Boolean(editingLocality) && (editingLocality?.published_property_count ?? 0) > 0;

  const sortList = (items: Locality[]) =>
    [...items].sort((a, b) => {
      const orderDiff = (a.insights_sort_order ?? 100) - (b.insights_sort_order ?? 100);
      if (orderDiff !== 0) return orderDiff;
      return a.name.localeCompare(b.name);
    });

  const handleToggleHomepageFeatured = async (loc: Locality) => {
    const nextValue = !loc.is_featured_homepage;
    setLocalities((prev) =>
      prev.map((l) => (l.id === loc.id ? { ...l, is_featured_homepage: nextValue } : l))
    );

    const res = await updateLocality(loc.id, { is_featured_homepage: nextValue });
    if (res.success && res.data) {
      setLocalities((prev) => prev.map((l) => (l.id === loc.id ? res.data! : l)));
      toast({
        title: nextValue ? 'Featured on Homepage' : 'Removed from Homepage',
        description: `"${loc.name}" homepage display updated.`,
        type: 'success',
      });
    } else {
      setLocalities((prev) =>
        prev.map((l) => (l.id === loc.id ? { ...l, is_featured_homepage: !nextValue } : l))
      );
      toast({
        title: 'Update Failed',
        description: res.error || 'Could not toggle homepage visibility.',
        type: 'error',
      });
    }
  };

  const handleToggleInsightsVisibility = async (loc: Locality) => {
    const nextValue = !loc.show_in_insights;
    setLocalities((prev) =>
      prev.map((l) => (l.id === loc.id ? { ...l, show_in_insights: nextValue } : l))
    );

    const res = await updateLocality(loc.id, { show_in_insights: nextValue });
    if (res.success && res.data) {
      setLocalities((prev) => prev.map((l) => (l.id === loc.id ? res.data! : l)));
      toast({
        title: nextValue ? 'Shown in Price Insights' : 'Hidden from Price Insights',
        description: `"${loc.name}" insights tab visibility updated.`,
        type: 'success',
      });
    } else {
      setLocalities((prev) =>
        prev.map((l) => (l.id === loc.id ? { ...l, show_in_insights: !nextValue } : l))
      );
      toast({
        title: 'Update Failed',
        description: res.error || 'Could not update insights visibility.',
        type: 'error',
      });
    }
  };

  const handleQuickMarkReviewed = async (loc: Locality) => {
    const res = await markLocalityReviewed(loc.id);
    if (res.success && res.data) {
      setLocalities((prev) => prev.map((l) => (l.id === loc.id ? res.data! : l)));
      toast({
        title: 'Locality Reviewed',
        description: `"${loc.name}" marked as reviewed.`,
        type: 'success',
      });
    } else {
      toast({
        title: 'Failed',
        description: res.error || 'Could not mark locality as reviewed.',
        type: 'error',
      });
    }
  };

  const handleCoverFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid File',
        description: 'Please select an image file (JPEG, PNG, WebP, AVIF).',
        type: 'error',
      });
      return;
    }

    setIsUploadingCover(true);
    setUploadProgress(0);

    try {
      const slug = slugify(formSlug || formName) || 'locality';
      const result = await uploadFileToR2(file, {
        folder: 'localities',
        entityType: 'locality',
        mediaCategory: 'cover',
        slug,
        onProgress: (percent) => setUploadProgress(percent),
      });

      setFormCoverImage(result.publicUrl);
      toast({
        title: 'Cover Uploaded',
        description: 'Locality cover banner uploaded to Cloudflare R2.',
        type: 'success',
      });
    } catch (err: any) {
      console.error('[LocalityCoverUpload] Error:', err);
      toast({
        title: 'Upload Failed',
        description: err.message || 'Failed to upload image to R2.',
        type: 'error',
      });
    } finally {
      setIsUploadingCover(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const filteredLocalities = localities.filter((loc) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      loc.name.toLowerCase().includes(q) ||
      loc.slug.toLowerCase().includes(q) ||
      (loc.parent_area || '').toLowerCase().includes(q) ||
      loc.description.toLowerCase().includes(q);
    const matchesRegion = regionFilter === 'all' || loc.region === regionFilter;
    const matchesReview = !onlyNeedsReview || Boolean(loc.needs_review);
    return matchesSearch && matchesRegion && matchesReview;
  });

  const openAddModal = () => {
    setEditingLocality(null);
    setFormName('');
    setFormSlug('');
    setSlugTouched(false);
    setFormParentArea('');
    setFormRegion('Vasai-Virar');
    setFormDescription('');
    setFormAvgPrice(5000);
    setFormCoverImage('/placeholder-property.jpg');
    setFormListingCount(0);
    setFormFeaturedHomepage(false);
    setFormCenterLat('');
    setFormCenterLng('');
    setFormShowInInsights(true);
    setFormInsightsSortOrder(100);
    setFormSeoTitle('');
    setFormSeoDescription('');
    setFormNeedsReview(false);
    setIsAddOpen(true);
  };

  const openEditModal = (loc: Locality) => {
    setIsAddOpen(false);
    setEditingLocality(loc);
    setFormName(loc.name);
    setFormSlug(loc.slug);
    setSlugTouched(true);
    setFormParentArea(loc.parent_area || loc.name);
    setFormRegion(loc.region);
    setFormDescription(loc.description);
    setFormAvgPrice(loc.avg_price_sqft);
    setFormCoverImage(loc.cover_image);
    setFormListingCount(loc.listing_count);
    setFormFeaturedHomepage(Boolean(loc.is_featured_homepage));
    setFormCenterLat(loc.center_lat != null ? String(loc.center_lat) : '');
    setFormCenterLng(loc.center_lng != null ? String(loc.center_lng) : '');
    setFormShowInInsights(Boolean(loc.show_in_insights));
    setFormInsightsSortOrder(loc.insights_sort_order ?? 100);
    setFormSeoTitle(loc.seo_title || '');
    setFormSeoDescription(loc.seo_description || '');
    setFormNeedsReview(Boolean(loc.needs_review));
  };

  const buildPayload = () => ({
    name: formName.trim(),
    slug: formSlug.trim() || slugify(formName),
    parent_area: formParentArea.trim() || formName.trim(),
    region: formRegion,
    description: formDescription.trim(),
    avg_price_sqft: Number(formAvgPrice),
    cover_image: formCoverImage.trim(),
    listing_count: Number(formListingCount) || 0,
    is_featured_homepage: formFeaturedHomepage,
    center_lat: formCenterLat.trim() === '' ? null : Number(formCenterLat),
    center_lng: formCenterLng.trim() === '' ? null : Number(formCenterLng),
    show_in_insights: formShowInInsights,
    insights_sort_order: Number(formInsightsSortOrder) || 100,
    seo_title: formSeoTitle.trim() || null,
    seo_description: formSeoDescription.trim() || null,
    needs_review: formNeedsReview,
  });

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const res = await createLocality(buildPayload());

      if (res.success && res.data) {
        setLocalities((prev) => sortList([...prev, res.data!]));
        toast({
          title: 'Locality Created',
          description: `"${res.data.name}" has been added.`,
          type: 'success',
        });
        setIsAddOpen(false);
      } else {
        toast({
          title: 'Validation Error',
          description: res.error || 'Failed to create locality.',
          type: 'error',
        });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLocality) return;
    setIsSubmitting(true);

    try {
      const payload = buildPayload();
      if (isSlugLockedForEdit) {
        payload.slug = editingLocality.slug;
      }

      const res = await updateLocality(editingLocality.id, payload);

      if (res.success && res.data) {
        setLocalities((prev) =>
          sortList(prev.map((l) => (l.id === editingLocality.id ? res.data! : l)))
        );
        toast({
          title: 'Locality Updated',
          description: `"${res.data.name}" updated successfully.`,
          type: 'success',
        });
        setEditingLocality(null);
      } else {
        toast({
          title: 'Update Failed',
          description: res.error || 'Failed to update locality.',
          type: 'error',
        });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingLocality) return;
    setIsSubmitting(true);

    try {
      const res = await deleteLocality(deletingLocality.id);
      if (res.success) {
        setLocalities((prev) => prev.filter((l) => l.id !== deletingLocality.id));
        toast({
          title: 'Locality Deleted',
          description: `"${deletingLocality.name}" has been removed.`,
          type: 'success',
        });
        setDeletingLocality(null);
      } else {
        toast({
          title: 'Delete Blocked',
          description: res.error || 'Could not delete locality.',
          type: 'error',
        });
      }
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
            <MapPin className="w-6 h-6 text-brand-orange" />
            Localities, Coordinates &amp; Insights Order
          </h1>
          <p className="text-body text-sm mt-1">
            Manage Western Corridor hubs, Insights visibility &amp; order, map coordinates, and SEO metadata
          </p>
        </div>
        <Button variant="primary" onClick={openAddModal}>
          <Plus className="w-4 h-4 mr-2" />
          Add Locality
        </Button>
      </div>

      {/* Region & Needs Review Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {['all', 'Palghar', 'Vasai-Virar', 'Western Suburbs'].map((region) => (
          <button
            key={region}
            type="button"
            onClick={() => setRegionFilter(region)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
              regionFilter === region
                ? 'bg-brand-orange text-white'
                : 'bg-surface text-body hover:bg-surface/80 hover:text-ink border border-border'
            }`}
          >
            {region} (
            {region === 'all'
              ? localities.length
              : localities.filter((l) => l.region === region).length}
            )
          </button>
        ))}

        <button
          type="button"
          onClick={() => setOnlyNeedsReview((prev) => !prev)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
            onlyNeedsReview
              ? 'bg-amber-600 text-white'
              : needsReviewCount > 0
              ? 'bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100'
              : 'bg-surface text-muted border border-border'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Needs Review ({needsReviewCount})</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-lg border border-border">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search locality, parent area, slug, or description..."
            className="w-full pl-9 pr-4 py-2 bg-surface border border-transparent rounded-md text-sm focus:outline-none focus:border-brand-orange focus:bg-white transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="text-xs text-muted">
          Showing <span className="font-semibold text-ink">{filteredLocalities.length}</span> of{' '}
          <span className="font-semibold text-ink">{localities.length}</span> localities
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface text-ink font-semibold border-b border-border">
              <tr>
                <th className="px-5 py-4">Locality Name</th>
                <th className="px-4 py-4">Parent / Region</th>
                <th className="px-4 py-4">Listings</th>
                <th className="px-4 py-4">Insights Tab</th>
                <th className="px-4 py-4">Coordinates</th>
                <th className="px-4 py-4">Homepage</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredLocalities.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <p className="text-ink font-semibold">No localities match your filter.</p>
                  </td>
                </tr>
              ) : (
                filteredLocalities.map((loc) => {
                  const totalProps = loc.total_property_count ?? 0;
                  const pubProps = loc.published_property_count ?? 0;
                  const hasCoords = loc.center_lat != null && loc.center_lng != null;

                  return (
                    <tr key={loc.id} className="hover:bg-surface/50 transition-colors">
                      <td className="px-5 py-4 font-medium text-ink">
                        <div className="flex items-center gap-3">
                          <div className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-border">
                            <Image
                              src={loc.cover_image || '/placeholder-property.jpg'}
                              alt={loc.name}
                              fill
                              unoptimized={!isConfiguredNextImageSrc(loc.cover_image || '/placeholder-property.jpg')}
                              className="object-cover"
                              sizes="40px"
                            />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold text-ink">{loc.name}</p>
                              {loc.needs_review && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                                  Needs Review
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted">/{loc.slug}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap text-body">
                        <p className="text-xs font-semibold text-ink">
                          {loc.parent_area || loc.name}
                        </p>
                        <span className="inline-flex items-center px-2 py-0.5 mt-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-800">
                          {loc.region}
                        </span>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap text-xs text-body">
                        <p className="font-semibold text-ink">{pubProps} published</p>
                        <p className="text-muted">
                          {totalProps} total &middot; ₹{loc.avg_price_sqft.toLocaleString('en-IN')}/sf
                        </p>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleInsightsVisibility(loc)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                            loc.show_in_insights
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-gray-100 text-gray-500 border border-transparent hover:bg-gray-200'
                          }`}
                          title="Toggle visibility in Price Insights"
                        >
                          {loc.show_in_insights ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                          <span>#{loc.insights_sort_order ?? 100}</span>
                        </button>
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        {hasCoords ? (
                          <span
                            className="inline-flex items-center gap-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 text-[11px] font-medium"
                            title={`${loc.center_lat}, ${loc.center_lng}`}
                          >
                            <Compass className="w-3 h-3" />
                            <span>
                              {Number(loc.center_lat).toFixed(3)}, {Number(loc.center_lng).toFixed(3)}
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-gray-100 text-gray-500 px-2 py-0.5 text-[11px]">
                            No coords
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleHomepageFeatured(loc)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                            loc.is_featured_homepage
                              ? 'bg-brand-orange/15 text-brand-orange border border-brand-orange/30'
                              : 'bg-gray-100 text-gray-500 hover:bg-gray-200 border border-transparent'
                          }`}
                          title={
                            loc.is_featured_homepage
                              ? 'Click to hide from Homepage Grid'
                              : 'Click to feature on Homepage Grid'
                          }
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              loc.is_featured_homepage ? 'fill-brand-orange text-brand-orange' : ''
                            }`}
                          />
                          {loc.is_featured_homepage ? 'Featured' : 'Hidden'}
                        </button>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1">
                          {loc.needs_review && (
                            <button
                              type="button"
                              onClick={() => handleQuickMarkReviewed(loc)}
                              className="p-2 text-amber-700 hover:bg-amber-50 rounded-md transition-colors"
                              title="Mark as Reviewed"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}
                          <Link
                            href={`/properties-in-${loc.slug}`}
                            target="_blank"
                            className="p-2 text-muted hover:text-ink hover:bg-surface rounded-md transition-colors"
                            title="View Live Page"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditModal(loc)}
                            className="p-2 text-muted hover:text-brand-orange hover:bg-brand-orange/10 rounded-md transition-colors"
                            title="Edit Locality"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingLocality(loc)}
                            className={`p-2 rounded-md transition-colors ${
                              totalProps > 0
                                ? 'text-gray-300 cursor-not-allowed'
                                : 'text-muted hover:text-error hover:bg-error/10'
                            }`}
                            title={
                              totalProps > 0
                                ? `Blocked: ${totalProps} properties assigned`
                                : 'Delete Locality'
                            }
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

      {/* Add / Edit Locality Modal */}
      <Modal
        isOpen={isAddOpen || !!editingLocality}
        onClose={() => {
          if (!isSubmitting) {
            setIsAddOpen(false);
            setEditingLocality(null);
          }
        }}
        title={isAddOpen ? 'Add New Locality' : `Edit Locality: ${editingLocality?.name}`}
      >
        <form onSubmit={isAddOpen ? handleCreateSubmit : handleEditSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Locality Name"
              placeholder="e.g. Borivali West"
              value={formName}
              onChange={(e) => {
                const nextName = e.target.value;
                setFormName(nextName);
                if (isAddOpen && !slugTouched) {
                  setFormSlug(slugify(nextName));
                }
              }}
              required
            />

            <div>
              <Input
                label="URL Slug"
                placeholder="e.g. borivali-west"
                value={formSlug}
                disabled={isSlugLockedForEdit}
                onChange={(e) => {
                  setSlugTouched(true);
                  setFormSlug(e.target.value.toLowerCase());
                }}
                required
              />
              {isSlugLockedForEdit ? (
                <p className="mt-1 text-[11px] text-amber-700 flex items-center gap-1">
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>
                    Slug is locked because this locality has{' '}
                    {editingLocality?.published_property_count} published listing(s).
                  </span>
                </p>
              ) : editingLocality && formSlug !== editingLocality.slug ? (
                <p className="mt-1 text-[11px] text-amber-700">
                  Warning: changing the slug changes its public URL (/properties-in-{formSlug}).
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Parent Area (Insights Group Tab)"
              placeholder="e.g. Borivali"
              value={formParentArea}
              onChange={(e) => setFormParentArea(e.target.value)}
            />
            <Select
              label="Corridor Region"
              value={formRegion}
              onChange={(e) => setFormRegion(e.target.value as Region)}
              options={[
                { label: 'Palghar Corridor', value: 'Palghar' },
                { label: 'Vasai-Virar Corridor', value: 'Vasai-Virar' },
                { label: 'Western Suburbs Corridor', value: 'Western Suburbs' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="Avg. Price (₹/sf)"
              type="number"
              placeholder="5200"
              value={formAvgPrice}
              onChange={(e) => setFormAvgPrice(e.target.value)}
              required
            />
            <Input
              label="Benchmark Count"
              type="number"
              placeholder="0"
              value={formListingCount}
              onChange={(e) => setFormListingCount(e.target.value)}
            />
            <Input
              label="Center Latitude"
              type="number"
              step="any"
              placeholder="19.2307"
              value={formCenterLat}
              onChange={(e) => setFormCenterLat(e.target.value)}
            />
            <Input
              label="Center Longitude"
              type="number"
              step="any"
              placeholder="72.8425"
              value={formCenterLng}
              onChange={(e) => setFormCenterLng(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink flex items-center justify-between">
              <span>Hero / Cover Image Banner</span>
              {isUploadingCover && (
                <span className="text-xs text-brand-orange font-medium flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Uploading ({uploadProgress}%)
                </span>
              )}
            </label>

            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleCoverFileUpload}
            />

            {formCoverImage ? (
              <div className="relative rounded-lg overflow-hidden border border-border bg-surface group">
                <div className="relative h-32 w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={formCoverImage}
                    alt="Locality Cover Preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-ink/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingCover}
                    >
                      <UploadCloud className="w-3.5 h-3.5 mr-1" /> Replace from Device
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="bg-white/90 text-error hover:bg-white"
                      onClick={() => setFormCoverImage('')}
                    >
                      Clear
                    </Button>
                  </div>
                </div>
                <div className="p-2 border-t border-border bg-white text-xs text-muted truncate">
                  {formCoverImage}
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border hover:border-brand-orange rounded-lg p-5 text-center cursor-pointer transition-colors bg-surface/50 hover:bg-surface flex flex-col items-center justify-center gap-1.5"
              >
                <UploadCloud className="w-5 h-5 text-brand-orange" />
                <p className="text-xs font-semibold text-ink">
                  {isUploadingCover ? 'Uploading to Cloudflare R2...' : 'Click to upload cover image to Cloudflare R2'}
                </p>
              </div>
            )}

            <Input
              placeholder="Or paste image URL..."
              value={formCoverImage}
              onChange={(e) => setFormCoverImage(e.target.value)}
              className="text-xs"
              required
            />
          </div>

          <Textarea
            label="Locality Description / Neighborhood Guide"
            placeholder="Connectivity, railway stations, schools, upcoming infrastructure..."
            rows={3}
            value={formDescription}
            onChange={(e) => setFormDescription(e.target.value)}
            required
          />

          <div className="p-3 rounded-lg border border-border bg-surface/50 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              SEO Metadata (Optional)
            </p>
            <Input
              label="SEO Title"
              placeholder={`Flats & Properties in ${formName || 'Locality'} | Property Spot Homes`}
              value={formSeoTitle}
              onChange={(e) => setFormSeoTitle(e.target.value)}
            />
            <Textarea
              label="SEO Meta Description"
              placeholder="Custom meta description (max 320 characters)..."
              rows={2}
              value={formSeoDescription}
              onChange={(e) => setFormSeoDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Insights Sort Order (North -> South)"
              type="number"
              min={0}
              max={9999}
              value={formInsightsSortOrder}
              onChange={(e) => setFormInsightsSortOrder(e.target.value)}
            />

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={formShowInInsights}
                  onChange={(e) => setFormShowInInsights(e.target.checked)}
                  className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange/20"
                />
                <span>Show in Property Price Insights tabs</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={formFeaturedHomepage}
                  onChange={(e) => setFormFeaturedHomepage(e.target.checked)}
                  className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange/20"
                />
                <span>Feature on Homepage Locality Grid</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={formNeedsReview}
                  onChange={(e) => setFormNeedsReview(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500/20"
                />
                <span>Needs Review (uncheck after verifying details)</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3">
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                setIsAddOpen(false);
                setEditingLocality(null);
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSubmitting}>
              {isAddOpen ? 'Create Locality' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deletingLocality}
        onClose={() => !isSubmitting && setDeletingLocality(null)}
        title="Delete Locality"
      >
        <div className="space-y-4">
          {(deletingLocality?.total_property_count ?? 0) > 0 ? (
            <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-900">
              <Lock className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold">Cannot delete this locality</p>
                <p className="mt-1">
                  <strong>&quot;{deletingLocality?.name}&quot;</strong> still has{' '}
                  <strong>{deletingLocality?.total_property_count}</strong> assigned property listing(s).
                </p>
                <p className="mt-1 text-xs">
                  Reassign or remove all linked properties first before deleting this locality.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 p-4 bg-error-light/30 border border-error/20 rounded-lg text-error">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold">Are you sure you want to delete this locality?</p>
                <p className="mt-1 text-ink font-medium">&quot;{deletingLocality?.name}&quot;</p>
                <p className="mt-1 text-xs text-body">
                  No properties are linked to this locality. This action cannot be undone.
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setDeletingLocality(null)}
              disabled={isSubmitting}
            >
              Close
            </Button>
            {(deletingLocality?.total_property_count ?? 0) === 0 && (
              <Button
                variant="primary"
                className="bg-error hover:bg-error/90 text-white"
                onClick={handleDeleteConfirm}
                isLoading={isSubmitting}
              >
                {isSubmitting ? 'Deleting...' : 'Delete Locality'}
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
