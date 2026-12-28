'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Search,
  Plus,
  FileText,
  Edit,
  Trash2,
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
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';
import { Input, Textarea, Select } from '@/components/ui/Input';
import {
  getAllPosts,
  upsertPost,
  deletePost,
  importStarterBlogPosts,
  type BlogPostRecord,
} from '@/lib/api/blog';
import { uploadFileToR2 } from '@/lib/upload/client-upload';
import { slugify } from '@/lib/utils/media-naming';
import { parseKeywordsInput } from '@/lib/seo/blog-seo';

const CATEGORIES = [
  'Real Estate Guide',
  'Locality Guide',
  'Buying Process',
  'Home Loans',
  'Investment Guide',
  'Area Comparison',
  'Legal & Finance',
  'NRI Buyers',
  'Market Trends',
  'Lifestyle',
  'Commercial',
  'Home & Living',
];

export default function AdminBlogPage() {
  const { toast } = useToast();
  const [posts, setPosts] = useState<BlogPostRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  // Editor modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPostRecord | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  // Delete confirmation modal
  const [deletingPost, setDeletingPost] = useState<BlogPostRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    excerpt: '',
    cover_image: '',
    cover_image_alt: '',
    category: 'Real Estate Guide',
    read_time: 5,
    author: 'Property Spot Team',
    content: '',
    seo_title: '',
    meta_description: '',
    focus_keyword: '',
    secondary_keywords_input: '',
    tagsInput: '',
    published: true,
  });

  const loadPosts = async () => {
    setIsLoading(true);
    try {
      const data = await getAllPosts();
      setPosts(data);
    } catch (err) {
      console.error('Error loading posts:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const filteredPosts = posts.filter((post) => {
    const matchesSearch =
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      post.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'published' && post.published) ||
      (statusFilter === 'draft' && !post.published);
    return matchesSearch && matchesStatus;
  });

  const openAddModal = () => {
    setEditingPost(null);
    setForm({
      title: '',
      slug: '',
      excerpt: '',
      cover_image: '',
      cover_image_alt: '',
      category: 'Real Estate Guide',
      read_time: 5,
      author: 'Property Spot Team',
      content: '',
      seo_title: '',
      meta_description: '',
      focus_keyword: '',
      secondary_keywords_input: '',
      tagsInput: '',
      published: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (post: BlogPostRecord) => {
    setEditingPost(post);
    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt || '',
      cover_image: post.cover_image || '',
      cover_image_alt: post.cover_image_alt || '',
      category: post.category || 'Real Estate Guide',
      read_time: post.read_time || 5,
      author: post.author || 'Property Spot Team',
      content: post.content || '',
      seo_title: post.seo_title || '',
      meta_description: post.meta_description || '',
      focus_keyword: post.focus_keyword || '',
      secondary_keywords_input: (post.secondary_keywords || []).join(', '),
      tagsInput: (post.tags || []).join(', '),
      published: Boolean(post.published),
    });
    setIsModalOpen(true);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      const targetSlug = slugify(form.slug || form.title) || 'blog-post';
      const result = await uploadFileToR2(file, {
        folder: 'blog',
        entityType: 'blog',
        mediaCategory: 'cover',
        slug: targetSlug,
        onProgress: (p) => setUploadProgress(p),
      });
      setForm((prev) => ({ ...prev, cover_image: result.publicUrl }));
      toast({
        title: 'Cover Uploaded',
        description: 'Blog cover image uploaded to Cloudflare R2.',
        type: 'success',
      });
    } catch (err: any) {
      toast({
        title: 'Upload Failed',
        description: err.message || 'Could not upload cover image.',
        type: 'error',
      });
    } finally {
      setIsUploadingCover(false);
      setUploadProgress(0);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const parsedTags = form.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const parsedSecondaryKeywords = parseKeywordsInput(form.secondary_keywords_input);

    const res = await upsertPost({
      id: editingPost?.id,
      title: form.title,
      slug: form.slug || slugify(form.title),
      excerpt: form.excerpt,
      cover_image: form.cover_image,
      cover_image_alt: form.cover_image_alt,
      category: form.category,
      read_time: Number(form.read_time) || 5,
      author: form.author,
      content: form.content,
      seo_title: form.seo_title,
      meta_description: form.meta_description,
      focus_keyword: form.focus_keyword,
      secondary_keywords: parsedSecondaryKeywords,
      tags: parsedTags,
      published: form.published,
    });

    setIsSaving(false);

    if (res.success) {
      await loadPosts();
      setIsModalOpen(false);
      toast({
        title: editingPost ? 'Article Updated' : 'Article Created',
        description: form.published
          ? 'Article saved and published live.'
          : 'Article saved as draft.',
        type: 'success',
      });
    } else {
      toast({
        title: 'Save Failed',
        description: res.error || 'Could not save article.',
        type: 'error',
      });
    }
  };

  const handleTogglePublished = async (post: BlogPostRecord) => {
    const nextPub = !post.published;
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, published: nextPub } : p)));
    const res = await upsertPost({
      id: post.id,
      title: post.title,
      slug: post.slug,
      content: post.content,
      excerpt: post.excerpt || '',
      cover_image: post.cover_image || '',
      cover_image_alt: post.cover_image_alt || '',
      category: post.category,
      read_time: post.read_time,
      author: post.author,
      seo_title: post.seo_title || '',
      meta_description: post.meta_description || '',
      focus_keyword: post.focus_keyword || '',
      secondary_keywords: post.secondary_keywords || [],
      tags: post.tags,
      published: nextPub,
    });

    if (res.success) {
      toast({
        title: nextPub ? 'Article Published' : 'Moved to Drafts',
        description: `"${post.title}" status updated.`,
        type: 'success',
      });
    } else {
      await loadPosts();
      toast({ title: 'Error', description: res.error || 'Could not update status.', type: 'error' });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingPost) return;
    setIsDeleting(true);
    const res = await deletePost(deletingPost.id);
    setIsDeleting(false);

    if (res.success) {
      setPosts((prev) => prev.filter((p) => p.id !== deletingPost.id));
      toast({
        title: 'Post Deleted',
        description: `"${deletingPost.title}" has been permanently removed.`,
        type: 'success',
      });
      setDeletingPost(null);
    } else {
      toast({
        title: 'Delete Failed',
        description: res.error || 'Could not delete article.',
        type: 'error',
      });
    }
  };

  const handleImportStarters = async () => {
    setIsImporting(true);
    const res = await importStarterBlogPosts();
    setIsImporting(false);
    if (res.success) {
      await loadPosts();
      toast({
        title: 'Starter Articles Imported',
        description: `${res.count} real estate articles imported into Supabase.`,
        type: 'success',
      });
    } else {
      toast({
        title: 'Import Failed',
        description: res.error || 'Could not import articles.',
        type: 'error',
      });
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Blog Management</h1>
          <p className="text-body text-sm mt-1">Create, publish, and manage real estate guides in Supabase</p>
        </div>
        <div className="flex items-center gap-2">
          {posts.length === 0 && !isLoading && (
            <Button variant="outline" onClick={handleImportStarters} disabled={isImporting}>
              <Sparkles className="w-4 h-4 mr-2 text-brand-orange" />
              {isImporting ? 'Importing...' : 'Import 12 Starter Articles'}
            </Button>
          )}
          <Button variant="primary" onClick={openAddModal}>
            <Plus className="w-4 h-4 mr-2" />
            Add New Post
          </Button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'published', 'draft'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
              statusFilter === tab
                ? 'bg-brand-orange text-white'
                : 'bg-surface text-body hover:text-ink border border-border'
            }`}
          >
            {tab} (
            {tab === 'all'
              ? posts.length
              : tab === 'published'
              ? posts.filter((p) => p.published).length
              : posts.filter((p) => !p.published).length}
            )
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-lg border border-border">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search by title, category, or author..."
            className="w-full pl-9 pr-4 py-2 bg-surface border border-transparent rounded-md text-sm focus:outline-none focus:border-brand-orange focus:bg-white transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="text-xs text-muted">
          Showing <span className="font-semibold text-ink">{filteredPosts.length}</span> articles
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface text-ink font-semibold border-b border-border">
              <tr>
                <th className="px-6 py-4">Article</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Author</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Created</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center text-muted">
                    Loading blog posts from Supabase...
                  </td>
                </tr>
              ) : filteredPosts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 bg-surface rounded-full flex items-center justify-center mb-4">
                        <FileText className="w-8 h-8 text-muted" />
                      </div>
                      <p className="text-ink font-semibold">No blog posts found.</p>
                      <p className="text-xs text-muted mt-1">
                        Click &quot;Add New Post&quot; to write your first article.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredPosts.map((post) => (
                  <tr key={post.id} className="border-b border-border hover:bg-surface/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3 max-w-[320px]">
                        {post.cover_image && (
                          <div className="w-12 h-9 rounded overflow-hidden border border-border shrink-0 bg-surface">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={post.cover_image} alt={post.title} className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-ink truncate">{post.title}</p>
                          <p className="text-xs text-muted truncate">/{post.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs font-medium text-body">
                      <span className="px-2.5 py-1 rounded-full bg-surface border border-border">
                        {post.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-body whitespace-nowrap">
                      {post.author}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleTogglePublished(post)}
                        className="inline-flex items-center gap-1 cursor-pointer"
                        title="Click to toggle publish status"
                      >
                        <Badge variant={post.published ? 'available' : 'draft'}>
                          {post.published ? (
                            <span className="flex items-center gap-1">
                              <Eye className="w-3 h-3" /> Published
                            </span>
                          ) : (
                            <span className="flex items-center gap-1">
                              <EyeOff className="w-3 h-3" /> Draft
                            </span>
                          )}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-body text-xs">
                      {new Date(post.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        {post.published && (
                          <Link
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            className="p-2 text-muted hover:text-brand-orange hover:bg-surface rounded-md transition-colors"
                            title="View live"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        )}
                        <button
                          onClick={() => openEditModal(post)}
                          className="p-2 text-muted hover:text-ink hover:bg-surface rounded-md transition-colors"
                          title="Edit post"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeletingPost(post)}
                          className="p-2 text-muted hover:text-error hover:bg-error/10 rounded-md transition-colors"
                          title="Delete post"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Post Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => !isSaving && setIsModalOpen(false)}
        title={editingPost ? `Edit Article: ${editingPost.title}` : 'Create New Blog Post'}
      >
        <form onSubmit={handleSavePost} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <Input
            label="Post Title"
            placeholder="Enter an engaging title..."
            value={form.title}
            onChange={(e) => {
              const title = e.target.value;
              setForm((prev) => ({
                ...prev,
                title,
                slug: editingPost ? prev.slug : slugify(title),
              }));
            }}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="URL Slug"
              placeholder="top-5-reasons-invest"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              required
            />
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              options={CATEGORIES.map((c) => ({ label: c, value: c }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Author"
              placeholder="Property Spot Team"
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
              required
            />
            <Input
              label="Estimated Read Time (mins)"
              type="number"
              min={1}
              value={form.read_time}
              onChange={(e) => setForm({ ...form, read_time: Number(e.target.value) })}
            />
          </div>

          {/* Cover Image R2 Uploader */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-ink flex items-center justify-between">
              <span>Cover Image</span>
              {isUploadingCover && (
                <span className="text-xs text-brand-orange flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Uploading ({uploadProgress}%)
                </span>
              )}
            </label>
            <input
              ref={coverInputRef}
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleCoverUpload}
            />
            {form.cover_image && (
              <div className="relative h-32 w-full rounded-lg overflow-hidden border border-border bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={form.cover_image} alt="Cover preview" className="w-full h-full object-cover" />
              </div>
            )}
            <div className="flex gap-2 items-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => coverInputRef.current?.click()}
                disabled={isUploadingCover}
              >
                <UploadCloud className="w-4 h-4 mr-1.5" />
                {isUploadingCover ? `Uploading (${uploadProgress}%)` : 'Upload to R2'}
              </Button>
              <Input
                placeholder="Or paste cover image URL..."
                value={form.cover_image}
                onChange={(e) => setForm({ ...form, cover_image: e.target.value })}
                className="flex-1 text-xs"
              />
            </div>
          </div>

          <Textarea
            label="Excerpt (Short Summary)"
            placeholder="Brief 1-2 sentence hook displayed on article cards..."
            rows={2}
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
          />

          <Textarea
            label="Article Content (HTML or Text)"
            placeholder="Write your full article content here..."
            rows={8}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            required
          />

          <Input
            label="Tags (comma separated)"
            placeholder="e.g. Real Estate, Virar, Investment"
            value={form.tagsInput}
            onChange={(e) => setForm({ ...form, tagsInput: e.target.value })}
          />

          <div className="p-4 rounded-xl border border-border bg-surface/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-ink">
                On-Page SEO Settings
              </span>
              {editingPost && form.slug.trim() !== editingPost.slug && (
                <span className="text-[11px] font-medium text-brand-orange">
                  Slug changed: 301 redirect auto-created
                </span>
              )}
            </div>

            <Input
              label={`SEO Title (Optional${form.seo_title ? ` · ${form.seo_title.length}/60` : ''})`}
              placeholder={`${form.title || 'Article Title'} | Property Spot Homes Blog`}
              value={form.seo_title}
              onChange={(e) => setForm({ ...form, seo_title: e.target.value })}
            />

            <Input
              label={`SEO Meta Description (Optional${form.meta_description ? ` · ${form.meta_description.length}/160` : ''})`}
              placeholder="Search engine summary..."
              value={form.meta_description}
              onChange={(e) => setForm({ ...form, meta_description: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Focus Keyword (Optional)"
                placeholder="e.g. 2 bhk flats in virar west"
                value={form.focus_keyword}
                onChange={(e) => setForm({ ...form, focus_keyword: e.target.value })}
              />
              <Input
                label="Cover Image Alt Text (Optional)"
                placeholder={form.title || 'Descriptive image alt text...'}
                value={form.cover_image_alt}
                onChange={(e) => setForm({ ...form, cover_image_alt: e.target.value })}
              />
            </div>

            <Input
              label="Secondary Keywords (comma separated)"
              placeholder="e.g. vasai virar property, maharera approved flats"
              value={form.secondary_keywords_input}
              onChange={(e) =>
                setForm({ ...form, secondary_keywords_input: e.target.value })
              }
            />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-lg border border-border bg-surface/60 cursor-pointer">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange/20"
            />
            <div>
              <span className="text-sm font-semibold text-ink block">Publish Immediately</span>
              <span className="text-xs text-muted">If unchecked, the post will remain saved as a private draft.</span>
            </div>
          </label>

          <div className="pt-4 flex justify-end gap-3 border-t border-border">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={isSaving}>
              {editingPost ? 'Update Post' : 'Save Post'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deletingPost}
        onClose={() => !isDeleting && setDeletingPost(null)}
        title="Delete Blog Post"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-error-light/30 border border-error/20 rounded-lg text-error">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Are you sure you want to delete this article?</p>
              <p className="mt-1 text-ink font-medium">&quot;{deletingPost?.title}&quot;</p>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDeletingPost(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              className="bg-error hover:bg-error/90 text-white"
              onClick={handleDeleteConfirm}
              isLoading={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Post'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
