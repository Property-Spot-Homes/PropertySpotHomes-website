'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Plus,
  Video,
  Edit,
  Trash2,
  Youtube,
  Instagram,
  Facebook,
  ExternalLink,
  UploadCloud,
  Loader2,
  AlertTriangle,
  Sparkles,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import {
  getAllSocialVideos,
  upsertSocialVideo,
  deleteSocialVideo,
  importStarterSocialVideos,
  type SocialVideoRecord,
  type SocialPlatform,
} from '@/lib/api/social-videos';
import { uploadFileToR2 } from '@/lib/upload/client-upload';
import { slugify } from '@/lib/utils/media-naming';

const FALLBACK_THUMB = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80';

export default function AdminSocialMediaPage() {
  const { toast } = useToast();
  const [videos, setVideos] = useState<SocialVideoRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal & Editor State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVideo, setEditingVideo] = useState<SocialVideoRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingThumb, setIsUploadingThumb] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);

  // Delete & Import State
  const [deletingVideo, setDeletingVideo] = useState<SocialVideoRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    platform: 'youtube' as SocialPlatform,
    video_url: '',
    thumbnail_url: '',
    likes_count: '0',
    sort_order: 1,
    is_visible: true,
  });

  const loadVideos = async () => {
    setIsLoading(true);
    try {
      const data = await getAllSocialVideos();
      setVideos(data);
    } catch (err) {
      console.error('Failed to load social videos:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadVideos();
  }, []);

  const filteredVideos = videos.filter(
    (v) =>
      v.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.platform.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'youtube':
        return <Youtube className="w-4 h-4 text-red-600" />;
      case 'instagram':
        return <Instagram className="w-4 h-4 text-pink-600" />;
      case 'facebook':
        return <Facebook className="w-4 h-4 text-blue-600" />;
      default:
        return <Video className="w-4 h-4 text-gray-600" />;
    }
  };

  const openAddModal = () => {
    setEditingVideo(null);
    setForm({
      title: '',
      platform: 'youtube',
      video_url: '',
      thumbnail_url: '',
      likes_count: '0',
      sort_order: videos.length + 1,
      is_visible: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (video: SocialVideoRecord) => {
    setEditingVideo(video);
    setForm({
      title: video.title,
      platform: video.platform,
      video_url: video.video_url,
      thumbnail_url: video.thumbnail_url || '',
      likes_count: video.likes_count || '0',
      sort_order: video.sort_order,
      is_visible: Boolean(video.is_visible),
    });
    setIsModalOpen(true);
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

    setIsUploadingThumb(true);
    setUploadProgress(0);
    try {
      const slug = slugify(form.title) || 'social-video';
      const result = await uploadFileToR2(file, {
        folder: 'social-media',
        entityType: 'social-media',
        mediaCategory: 'thumbnail',
        slug,
        onProgress: (p) => setUploadProgress(p),
      });
      setForm((prev) => ({ ...prev, thumbnail_url: result.publicUrl }));
      toast({
        title: 'Thumbnail Uploaded',
        description: 'Thumbnail saved to Cloudflare R2.',
        type: 'success',
      });
    } catch (err: any) {
      toast({
        title: 'Upload Failed',
        description: err.message || 'Could not upload thumbnail.',
        type: 'error',
      });
    } finally {
      setIsUploadingThumb(false);
      setUploadProgress(0);
      if (thumbInputRef.current) thumbInputRef.current.value = '';
    }
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const res = await upsertSocialVideo({
      id: editingVideo?.id,
      title: form.title,
      platform: form.platform,
      video_url: form.video_url,
      thumbnail_url: form.thumbnail_url,
      likes_count: form.likes_count,
      sort_order: Number(form.sort_order) || 0,
      is_visible: form.is_visible,
    });
    setIsSaving(false);

    if (res.success) {
      await loadVideos();
      setIsModalOpen(false);
      toast({
        title: editingVideo ? 'Video Updated' : 'Video Added',
        description: 'Social media feed has been updated in Supabase.',
        type: 'success',
      });
    } else {
      toast({
        title: 'Save Failed',
        description: res.error || 'Could not save video.',
        type: 'error',
      });
    }
  };

  const handleToggleVisibility = async (video: SocialVideoRecord) => {
    const nextVisible = !video.is_visible;
    setVideos((prev) => prev.map((v) => (v.id === video.id ? { ...v, is_visible: nextVisible } : v)));

    const res = await upsertSocialVideo({
      id: video.id,
      title: video.title,
      platform: video.platform,
      video_url: video.video_url,
      thumbnail_url: video.thumbnail_url || '',
      likes_count: video.likes_count || '0',
      sort_order: video.sort_order,
      is_visible: nextVisible,
    });

    if (!res.success) {
      await loadVideos();
      toast({ title: 'Error', description: res.error || 'Could not update visibility.', type: 'error' });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingVideo) return;
    setIsDeleting(true);
    const res = await deleteSocialVideo(deletingVideo.id);
    setIsDeleting(false);

    if (res.success) {
      setVideos((prev) => prev.filter((v) => v.id !== deletingVideo.id));
      toast({
        title: 'Video Deleted',
        description: `"${deletingVideo.title}" removed from feed.`,
        type: 'success',
      });
      setDeletingVideo(null);
    } else {
      toast({
        title: 'Delete Failed',
        description: res.error || 'Could not delete video.',
        type: 'error',
      });
    }
  };

  const handleImportStarters = async () => {
    setIsImporting(true);
    const res = await importStarterSocialVideos();
    setIsImporting(false);
    if (res.success) {
      await loadVideos();
      toast({
        title: 'Starter Videos Imported',
        description: `${res.count} social media videos imported into Supabase.`,
        type: 'success',
      });
    } else {
      toast({ title: 'Import Failed', description: res.error || 'Could not import videos.', type: 'error' });
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Social Media Feed</h1>
          <p className="text-body text-sm mt-1">Manage videos displayed on the homepage &quot;Watch &amp; Tour&quot; section</p>
        </div>
        <div className="flex items-center gap-2">
          {videos.length === 0 && !isLoading && (
            <Button variant="outline" onClick={handleImportStarters} disabled={isImporting}>
              <Sparkles className="w-4 h-4 mr-2 text-brand-orange" />
              {isImporting ? 'Importing...' : 'Import 5 Starter Videos'}
            </Button>
          )}
          <Button variant="primary" onClick={openAddModal}>
            <Plus className="w-4 h-4 mr-2" />
            Add Video
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-lg border border-border">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search videos by title or platform..."
            className="w-full pl-9 pr-4 py-2 bg-surface border border-transparent rounded-md text-sm focus:outline-none focus:border-brand-orange focus:bg-white transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="text-xs text-muted">
          Showing <span className="font-semibold text-ink">{filteredVideos.length}</span> videos
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="p-16 text-center bg-white rounded-lg border border-border text-muted">
          Loading social videos from Supabase...
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-lg border border-border">
          <Video className="w-10 h-10 text-muted mx-auto mb-3" />
          <p className="text-ink font-semibold">No social media videos found.</p>
          <p className="text-xs text-muted mt-1">Click &quot;Add Video&quot; to feature property walkthroughs on your homepage.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVideos.map((video) => (
            <div key={video.id} className="bg-white rounded-lg border border-border overflow-hidden flex flex-col group">
              <div className="relative aspect-video bg-gray-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={video.thumbnail_url || FALLBACK_THUMB}
                  alt={video.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <a
                    href={video.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 bg-white/20 backdrop-blur-sm rounded-full text-white hover:bg-brand-orange transition-colors"
                  >
                    <ExternalLink className="w-6 h-6" />
                  </a>
                </div>
                <div className="absolute top-3 left-3 bg-white/90 px-2 py-1 rounded shadow-sm flex items-center gap-1.5">
                  {getPlatformIcon(video.platform)}
                  <span className="text-xs font-semibold capitalize">{video.platform}</span>
                </div>
                <div className="absolute top-3 right-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(video)}
                    className="p-1.5 bg-white/90 rounded-md text-ink hover:text-brand-orange transition-colors shadow-sm"
                    title="Edit Video"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingVideo(video)}
                    className="p-1.5 bg-white/90 rounded-md text-ink hover:text-error transition-colors shadow-sm"
                    title="Delete Video"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-bold text-brand-orange bg-brand-orange/10 px-1.5 py-0.5 rounded">
                      #{video.sort_order}
                    </span>
                    <span className="text-[11px] text-muted">
                      {new Date(video.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="font-bold text-ink text-sm line-clamp-2" title={video.title}>
                    {video.title}
                  </h3>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-sm text-body">Homepage Visibility</span>
                  <button
                    type="button"
                    onClick={() => handleToggleVisibility(video)}
                    className="cursor-pointer"
                    title="Click to toggle visibility"
                  >
                    <Badge variant={video.is_visible ? 'available' : 'draft'}>
                      {video.is_visible ? (
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" /> Active on Home
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <EyeOff className="w-3 h-3" /> Hidden
                        </span>
                      )}
                    </Badge>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Video Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => !isSaving && setIsModalOpen(false)}
        title={editingVideo ? 'Edit Social Media Video' : 'Add Social Media Video'}
      >
        <form onSubmit={handleSaveVideo} className="space-y-4 max-h-[75vh] overflow-y-auto px-1">
          <Input
            label="Video Title"
            placeholder="e.g. 3 BHK Tour in Virar West"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <Select
            label="Platform"
            value={form.platform}
            onChange={(e) => setForm({ ...form, platform: e.target.value as SocialPlatform })}
            options={[
              { label: 'YouTube', value: 'youtube' },
              { label: 'Instagram', value: 'instagram' },
              { label: 'Facebook', value: 'facebook' },
              { label: 'TikTok', value: 'tiktok' },
            ]}
          />
          <Input
            label="Video URL"
            type="url"
            placeholder="https://youtube.com/watch?v=..."
            value={form.video_url}
            onChange={(e) => setForm({ ...form, video_url: e.target.value })}
            required
          />

          {/* Thumbnail Uploader */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink flex items-center justify-between">
              <span>Thumbnail Image</span>
              {isUploadingThumb && (
                <span className="text-xs text-brand-orange flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Uploading ({uploadProgress}%)
                </span>
              )}
            </label>
            <input
              ref={thumbInputRef}
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleThumbnailUpload}
            />
            {form.thumbnail_url && (
              <div className="relative h-28 w-full rounded-lg overflow-hidden border border-border bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={form.thumbnail_url} alt="Thumbnail preview" className="w-full h-full object-cover" />
              </div>
            )}
            <div className="flex gap-2 items-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => thumbInputRef.current?.click()}
                disabled={isUploadingThumb}
              >
                <UploadCloud className="w-4 h-4 mr-1.5" />
                {isUploadingThumb ? `Uploading (${uploadProgress}%)` : 'Upload to R2'}
              </Button>
              <Input
                placeholder="Or paste thumbnail URL..."
                value={form.thumbnail_url}
                onChange={(e) => setForm({ ...form, thumbnail_url: e.target.value })}
                className="flex-1 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 items-center">
            <Input
              label="Sort Order"
              type="number"
              value={form.sort_order}
              onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })}
            />
            <label className="flex items-center gap-2 pt-5 text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_visible}
                onChange={(e) => setForm({ ...form, is_visible: e.target.checked })}
                className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange/20"
              />
              Visible on Homepage
            </label>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-border">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSaving}>
              {editingVideo ? 'Update Video' : 'Save Video'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deletingVideo}
        onClose={() => !isDeleting && setDeletingVideo(null)}
        title="Delete Social Video"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-error-light/30 border border-error/20 rounded-lg text-error">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Are you sure you want to remove this video?</p>
              <p className="mt-1 text-ink font-medium">&quot;{deletingVideo?.title}&quot;</p>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeletingVideo(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              className="bg-error hover:bg-error/90 text-white"
              onClick={handleDeleteConfirm}
              isLoading={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Video'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
