'use client';

import React, { useState, useRef, useCallback } from 'react';
import { Upload, X, FileText, Loader2, ChevronUp, ChevronDown, Video, ExternalLink, CheckCircle2 } from 'lucide-react';
import { uploadFileToR2, deleteFileFromR2 } from '@/lib/upload/client-upload';
import { parseVideoLink, validateVideoLinkInput } from '@/lib/utils/video-link';

export interface MediaState {
  coverImage: string;
  gallery: string[];        // ordered list of additional image URLs
  brochureUrl: string;      // R2 PDF URL (empty string if none)
  videoUrl: string;         // Social / video link URL (empty string if none)
  uploadedVideoUrl: string; // Direct R2 video URL (empty string if none)
}

interface UploadingItem {
  id: string;
  filename: string;
  progress: number;
  error?: string;
}

interface MediaUploaderProps {
  propertyId?: string; // undefined in 'create' mode
  propertySlug?: string;
  initialCoverImage?: string;
  initialGallery?: string[];
  initialBrochureUrl?: string;
  initialVideoUrl?: string;
  initialUploadedVideoUrl?: string;
  onChange: (media: MediaState) => void;
}

const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/webp,image/avif';
const ACCEPTED_PDF_TYPES = 'application/pdf';
const ACCEPTED_VIDEO_TYPES = 'video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov';
const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

function normalizeVideoFile(file: File): File | null {
  const allowed = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
  if (allowed.has(file.type)) return file;
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.mp4')) return new File([file], file.name, { type: 'video/mp4' });
  if (lower.endsWith('.webm')) return new File([file], file.name, { type: 'video/webm' });
  if (lower.endsWith('.mov')) return new File([file], file.name, { type: 'video/quicktime' });
  return null;
}

export function MediaUploader({
  propertyId,
  propertySlug,
  initialCoverImage = '',
  initialGallery = [],
  initialBrochureUrl = '',
  initialVideoUrl = '',
  initialUploadedVideoUrl = '',
  onChange,
}: MediaUploaderProps) {
  const [coverImage, setCoverImageState] = useState(initialCoverImage);
  const [gallery, setGallery] = useState<string[]>(initialGallery);
  const [brochureUrl, setBrochureUrl] = useState(initialBrochureUrl);
  const [brochureName, setBrochureName] = useState('');
  const [videoUrl, setVideoUrl] = useState(initialVideoUrl);
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState(initialUploadedVideoUrl);
  const [uploadedVideoName, setUploadedVideoName] = useState('');
  const [uploadingCover, setUploadingCover] = useState<UploadingItem | null>(null);
  const [uploadingGallery, setUploadingGallery] = useState<UploadingItem[]>([]);
  const [uploadingBrochure, setUploadingBrochure] = useState<UploadingItem | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState<UploadingItem | null>(null);
  const [dedupeNotice, setDedupeNotice] = useState<string | null>(null);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const brochureInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Notify parent of any state change
  const notify = useCallback(
    (updates: Partial<MediaState>) => {
      onChange({
        coverImage,
        gallery,
        brochureUrl,
        videoUrl,
        uploadedVideoUrl,
        ...updates,
      });
    },
    [coverImage, gallery, brochureUrl, videoUrl, uploadedVideoUrl, onChange]
  );

  // ── Cover Image ────────────────────────────────────────────────────────────

  const handleCoverUpload = async (file: File) => {
    const id = crypto.randomUUID();
    setUploadingCover({ id, filename: file.name, progress: 0 });
    try {
      const result = await uploadFileToR2(file, {
        folder: 'properties',
        propertyId,
        onProgress: (p) => setUploadingCover((prev) => prev ? { ...prev, progress: p } : null),
      });
      setCoverImageState(result.publicUrl);
      setUploadingCover(null);
      if (result.deduplicated) {
        setDedupeNotice(`Reused existing uploaded file for "${file.name}" (SHA-256 match).`);
      }
      notify({ coverImage: result.publicUrl });
    } catch (err: any) {
      setUploadingCover((prev) => prev ? { ...prev, error: err.message } : null);
    }
  };

  const removeCoverImage = async () => {
    const prevUrl = coverImage;
    setCoverImageState('');
    setUploadingCover(null);
    notify({ coverImage: '' });
    if (prevUrl) {
      void deleteFileFromR2({ fileKey: prevUrl }).catch(() => {});
    }
  };

  // ── Gallery Images ─────────────────────────────────────────────────────────

  const handleGalleryUpload = async (files: FileList) => {
    const fileArray = Array.from(files);
    const newItems: UploadingItem[] = fileArray.map((f) => ({
      id: crypto.randomUUID(),
      filename: f.name,
      progress: 0,
    }));
    setUploadingGallery((prev) => [...prev, ...newItems]);

    const results = await Promise.allSettled(
      fileArray.map((file, i) =>
        uploadFileToR2(file, {
          folder: 'properties',
          propertyId,
          onProgress: (p) =>
            setUploadingGallery((prev) =>
              prev.map((item) => (item.id === newItems[i].id ? { ...item, progress: p } : item))
            ),
        }).catch((err) => {
          setUploadingGallery((prev) =>
            prev.map((item) =>
              item.id === newItems[i].id ? { ...item, error: err.message } : item
            )
          );
          return null;
        })
      )
    );

    const successResults = results
      .map((r) => (r.status === 'fulfilled' && r.value ? r.value : null))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));

    const reusedCount = successResults.filter((r) => r.deduplicated).length;
    if (reusedCount > 0) {
      setDedupeNotice(
        `Reused ${reusedCount} existing uploaded file${reusedCount === 1 ? '' : 's'} (SHA-256 match).`
      );
    }

    const successUrls = successResults.map((r) => r.publicUrl);

    const nextGallery = [...gallery, ...successUrls];
    setGallery(nextGallery);
    // Remove completed items from uploading list after short delay
    setTimeout(() => {
      setUploadingGallery((prev) =>
        prev.filter((item) => !newItems.some((n) => n.id === item.id))
      );
    }, 1500);
    notify({ gallery: nextGallery });
  };

  const removeGalleryImage = async (index: number) => {
    const removedUrl = gallery[index];
    const next = gallery.filter((_, i) => i !== index);
    setGallery(next);
    notify({ gallery: next });
    if (removedUrl) {
      void deleteFileFromR2({ fileKey: removedUrl }).catch(() => {});
    }
  };

  const moveGalleryImage = (index: number, direction: 'up' | 'down') => {
    const next = [...gallery];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= next.length) return;
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
    setGallery(next);
    notify({ gallery: next });
  };

  // ── Brochure ───────────────────────────────────────────────────────────────

  const handleBrochureUpload = async (file: File) => {
    const id = crypto.randomUUID();
    setUploadingBrochure({ id, filename: file.name, progress: 0 });
    try {
      const result = await uploadFileToR2(file, {
        folder: 'brochures',
        propertyId,
        onProgress: (p) =>
          setUploadingBrochure((prev) => prev ? { ...prev, progress: p } : null),
      });
      setBrochureUrl(result.publicUrl);
      setBrochureName(file.name);
      setUploadingBrochure(null);
      if (result.deduplicated) {
        setDedupeNotice(`Reused existing uploaded brochure "${file.name}" (SHA-256 match).`);
      }
      notify({ brochureUrl: result.publicUrl });
    } catch (err: any) {
      setUploadingBrochure((prev) => prev ? { ...prev, error: err.message } : null);
    }
  };

  const removeBrochure = () => {
    const prevUrl = brochureUrl;
    setBrochureUrl('');
    setBrochureName('');
    setUploadingBrochure(null);
    notify({ brochureUrl: '' });
    if (prevUrl) {
      void deleteFileFromR2({ fileKey: prevUrl }).catch(() => {});
    }
  };

  // ── Video URL ──────────────────────────────────────────────────────────────

  const handleVideoUrlChange = (val: string) => {
    setVideoUrl(val);
    notify({ videoUrl: val });
  };

  // ── Direct Uploaded Video (No Social Media) ───────────────────────────────

  const handleDirectVideoUpload = async (rawFile: File) => {
    const id = crypto.randomUUID();
    const normalizedFile = normalizeVideoFile(rawFile);
    if (!normalizedFile) {
      setUploadingVideo({
        id,
        filename: rawFile.name,
        progress: 0,
        error: 'Unsupported video format. Please upload MP4, WebM, or MOV.',
      });
      return;
    }

    if (normalizedFile.size > MAX_VIDEO_SIZE_BYTES) {
      setUploadingVideo({
        id,
        filename: normalizedFile.name,
        progress: 0,
        error: 'Video file too large. Maximum size is 100 MB.',
      });
      return;
    }

    setUploadingVideo({ id, filename: normalizedFile.name, progress: 0 });
    try {
      const result = await uploadFileToR2(normalizedFile, {
        folder: 'properties',
        propertyId,
        entityType: propertySlug ? 'property' : undefined,
        slug: propertySlug || undefined,
        mediaCategory: 'video',
        onProgress: (p) =>
          setUploadingVideo((prev) => (prev ? { ...prev, progress: p } : null)),
      });
      setUploadedVideoUrl(result.publicUrl);
      setUploadedVideoName(normalizedFile.name);
      setUploadingVideo(null);
      if (result.deduplicated) {
        setDedupeNotice(`Reused existing uploaded video "${normalizedFile.name}" (SHA-256 match).`);
      }
      notify({ uploadedVideoUrl: result.publicUrl });
    } catch (err: any) {
      setUploadingVideo((prev) =>
        prev ? { ...prev, error: err?.message || 'Video upload failed.' } : null
      );
    }
  };

  const removeDirectVideo = () => {
    const prevUrl = uploadedVideoUrl;
    setUploadedVideoUrl('');
    setUploadedVideoName('');
    setUploadingVideo(null);
    if (videoInputRef.current) videoInputRef.current.value = '';
    notify({ uploadedVideoUrl: '' });
    if (prevUrl) {
      void deleteFileFromR2({ fileKey: prevUrl }).catch(() => {});
    }
  };

  const videoValidation = validateVideoLinkInput(videoUrl);
  const parsedVideo = videoValidation.valid ? videoValidation.parsed : parseVideoLink(videoUrl);

  // ── Drag-and-drop helpers ──────────────────────────────────────────────────

  const onDrop = (
    e: React.DragEvent,
    handler: (files: FileList) => void
  ) => {
    e.preventDefault();
    if (e.dataTransfer.files.length > 0) handler(e.dataTransfer.files);
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {dedupeNotice && (
        <div className="flex items-start justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{dedupeNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setDedupeNotice(null)}
            className="text-emerald-700 hover:text-emerald-900 font-semibold shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Cover Image */}
      <div>
        <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
          Cover Image <span className="text-brand-orange">*</span>
        </label>
        {uploadingCover ? (
          <div className="border border-border rounded-lg p-4 bg-gray-50 space-y-2">
            <div className="flex items-center gap-2 text-xs text-muted">
              <Loader2 className="h-4 w-4 animate-spin text-brand-orange" />
              <span>Uploading {uploadingCover.filename}…</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div
                className="bg-brand-orange h-1.5 rounded-full transition-all"
                style={{ width: `${uploadingCover.progress}%` }}
              />
            </div>
            {uploadingCover.error && (
              <p className="text-xs text-red-500">{uploadingCover.error}</p>
            )}
          </div>
        ) : coverImage ? (
          <div className="relative w-full h-40 rounded-lg overflow-hidden border border-border bg-gray-100 group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverImage} alt="Cover" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                className="bg-white text-ink text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-gray-100"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={removeCoverImage}
                className="bg-red-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-red-600"
              >
                Remove
              </button>
            </div>
          </div>
        ) : (
          <div
            className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-brand-orange transition-colors bg-gray-50"
            onClick={() => coverInputRef.current?.click()}
            onDrop={(e) => onDrop(e, (files) => files[0] && handleCoverUpload(files[0]))}
            onDragOver={(e) => e.preventDefault()}
          >
            <Upload className="h-8 w-8 text-muted mx-auto mb-2" />
            <p className="text-sm text-muted">Drag & drop or <span className="text-brand-orange font-semibold">click to upload</span></p>
            <p className="text-xs text-muted mt-1">JPEG, PNG, WebP — max 10 MB</p>
          </div>
        )}
        <input
          ref={coverInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleCoverUpload(e.target.files[0])}
        />
      </div>

      {/* Gallery Images */}
      <div>
        <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
          Gallery Images (up to 15)
        </label>
        {gallery.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-3">
            {gallery.map((url, idx) => (
              <div key={url + idx} className="relative group aspect-square rounded-lg overflow-hidden border border-border bg-gray-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                  <div className="flex gap-1">
                    <button type="button" onClick={() => moveGalleryImage(idx, 'up')} disabled={idx === 0} className="p-1 bg-white/80 rounded disabled:opacity-30">
                      <ChevronUp className="h-3 w-3 text-ink" />
                    </button>
                    <button type="button" onClick={() => moveGalleryImage(idx, 'down')} disabled={idx === gallery.length - 1} className="p-1 bg-white/80 rounded disabled:opacity-30">
                      <ChevronDown className="h-3 w-3 text-ink" />
                    </button>
                  </div>
                  <button type="button" onClick={() => removeGalleryImage(idx)} className="p-1 bg-red-500 rounded">
                    <X className="h-3 w-3 text-white" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        {uploadingGallery.map((item) => (
          <div key={item.id} className="flex items-center gap-2 text-xs text-muted mb-1">
            <Loader2 className="h-3 w-3 animate-spin text-brand-orange shrink-0" />
            <span className="truncate">{item.filename}</span>
            <span className="shrink-0">{item.progress}%</span>
            {item.error && <span className="text-red-500">{item.error}</span>}
          </div>
        ))}
        {gallery.length < 15 && (
          <div
            className="border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-brand-orange transition-colors bg-gray-50"
            onClick={() => galleryInputRef.current?.click()}
            onDrop={(e) => onDrop(e, handleGalleryUpload)}
            onDragOver={(e) => e.preventDefault()}
          >
            <Upload className="h-5 w-5 text-muted mx-auto mb-1" />
            <p className="text-xs text-muted">Add more photos — drag & drop or click</p>
          </div>
        )}
        <input
          ref={galleryInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          multiple
          className="hidden"
          onChange={(e) => e.target.files && handleGalleryUpload(e.target.files)}
        />
      </div>

      {/* Brochure / Floor Plan */}
      <div>
        <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
          Brochure / Floor Plan (PDF)
        </label>
        {uploadingBrochure ? (
          <div className="border border-border rounded-lg p-3 bg-gray-50 space-y-1">
            <div className="flex items-center gap-2 text-xs text-muted">
              <Loader2 className="h-4 w-4 animate-spin text-brand-orange" />
              <span>Uploading {uploadingBrochure.filename}…</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div className="bg-brand-orange h-1.5 rounded-full transition-all" style={{ width: `${uploadingBrochure.progress}%` }} />
            </div>
            {uploadingBrochure.error && <p className="text-xs text-red-500">{uploadingBrochure.error}</p>}
          </div>
        ) : brochureUrl ? (
          <div className="flex items-center gap-3 border border-border rounded-lg p-3 bg-gray-50">
            <FileText className="h-5 w-5 text-brand-orange shrink-0" />
            <a href={brochureUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-orange underline truncate flex-1">
              {brochureName || 'View Brochure'}
            </a>
            <button type="button" onClick={removeBrochure} className="p-1 hover:bg-gray-200 rounded">
              <X className="h-4 w-4 text-muted" />
            </button>
          </div>
        ) : (
          <div
            className="border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-brand-orange transition-colors bg-gray-50"
            onClick={() => brochureInputRef.current?.click()}
            onDrop={(e) => onDrop(e, (files) => files[0] && handleBrochureUpload(files[0]))}
            onDragOver={(e) => e.preventDefault()}
          >
            <FileText className="h-5 w-5 text-muted mx-auto mb-1" />
            <p className="text-xs text-muted">Upload PDF — max 25 MB</p>
          </div>
        )}
        <input
          ref={brochureInputRef}
          type="file"
          accept={ACCEPTED_PDF_TYPES}
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleBrochureUpload(e.target.files[0])}
        />
      </div>

      {/* Video Link (Instagram, YouTube, Facebook, Vimeo) */}
      <div>
        <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-2">
          Video link (Instagram, YouTube, Facebook, Vimeo)
        </label>
        <input
          type="url"
          placeholder="https://www.instagram.com/reel/... or https://www.youtube.com/watch?v=..."
          value={videoUrl}
          onChange={(e) => handleVideoUrlChange(e.target.value)}
          className="w-full rounded-md border border-border bg-white px-3 py-2 text-xs text-ink focus:outline-none focus:border-brand-orange focus:ring-1 focus:ring-brand-orange"
        />
        <p className="text-[11px] text-muted mt-1">
          Optional. Supports Instagram, YouTube, Facebook, Vimeo embeds, or any HTTPS video link.
        </p>
        {videoUrl.trim() !== '' && !videoValidation.valid && (
          <p className="text-xs text-red-500 mt-1">
            {videoValidation.error || 'Enter a valid HTTPS video link (Instagram, YouTube, Facebook, Vimeo).'}
          </p>
        )}
        {videoValidation.valid && parsedVideo?.embedUrl && (
          <div className="mt-2 rounded-lg overflow-hidden border border-border aspect-video bg-black">
            <iframe
              src={parsedVideo.embedUrl}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}
        {videoValidation.valid && parsedVideo && !parsedVideo.embedUrl && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-border bg-gray-50 px-3 py-2 text-xs">
            <span className="text-muted truncate">{parsedVideo.canonicalUrl}</span>
            <a
              href={parsedVideo.canonicalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-brand-orange font-semibold hover:underline shrink-0"
            >
              <span>Watch video</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}
      </div>

      {/* Direct Video Upload (For properties without a social media video) */}
      <div>
        <label className="block text-xs font-semibold text-ink uppercase tracking-wider mb-1">
          Upload Property Video (No Social Media Presence — Optional)
        </label>
        <p className="text-[11px] text-muted mb-2">
          Upload a video file directly if the property does not have a YouTube or social media link (MP4, WebM, MOV — max 100 MB).
        </p>

        {uploadingVideo ? (
          <div className="border border-border rounded-lg p-3 bg-gray-50 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-muted">
              <div className="flex items-center gap-2 min-w-0">
                {!uploadingVideo.error ? (
                  <Loader2 className="h-4 w-4 animate-spin text-brand-orange shrink-0" />
                ) : (
                  <Video className="h-4 w-4 text-red-500 shrink-0" />
                )}
                <span className="truncate">{uploadingVideo.filename}</span>
              </div>
              {uploadingVideo.error ? (
                <button
                  type="button"
                  onClick={removeDirectVideo}
                  className="text-xs text-muted hover:text-ink font-medium shrink-0"
                >
                  Dismiss
                </button>
              ) : (
                <span className="shrink-0 font-medium">{uploadingVideo.progress}%</span>
              )}
            </div>
            {!uploadingVideo.error && (
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div
                  className="bg-brand-orange h-1.5 rounded-full transition-all"
                  style={{ width: `${uploadingVideo.progress}%` }}
                />
              </div>
            )}
            {uploadingVideo.error && (
              <p className="text-xs text-red-500">{uploadingVideo.error}</p>
            )}
          </div>
        ) : uploadedVideoUrl ? (
          <div className="space-y-2">
            <div className="rounded-lg overflow-hidden border border-border bg-black">
              <video
                src={uploadedVideoUrl}
                controls
                playsInline
                preload="metadata"
                className="w-full max-h-60 object-contain"
              />
            </div>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted truncate">
                {uploadedVideoName || 'Uploaded video attached'}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="px-2.5 py-1 rounded border border-border bg-white text-ink font-semibold hover:bg-gray-50"
                >
                  Replace Video
                </button>
                <button
                  type="button"
                  onClick={removeDirectVideo}
                  className="px-2.5 py-1 rounded bg-red-500 text-white font-semibold hover:bg-red-600"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            className="border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-brand-orange transition-colors bg-gray-50"
            onClick={() => videoInputRef.current?.click()}
            onDrop={(e) => onDrop(e, (files) => files[0] && handleDirectVideoUpload(files[0]))}
            onDragOver={(e) => e.preventDefault()}
          >
            <Video className="h-5 w-5 text-muted mx-auto mb-1" />
            <p className="text-xs text-muted">
              Drag &amp; drop or <span className="text-brand-orange font-semibold">click to upload video</span>
            </p>
            <p className="text-[11px] text-muted mt-1">MP4, WebM, MOV — max 100 MB</p>
          </div>
        )}

        <input
          ref={videoInputRef}
          type="file"
          accept={ACCEPTED_VIDEO_TYPES}
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleDirectVideoUpload(e.target.files[0])}
        />
      </div>

    </div>
  );
}
