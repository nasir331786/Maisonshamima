import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Film,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_VIDEO_SHOWCASE,
  type ShowcaseVideoItem,
  type VideoCategory,
  type VideoShowcaseSnapshot,
} from '../data/videoLibrary';
import { luxButtonClass } from './Motion';

interface AdminVideoManagerProps {
  adminToken: string;
  onConfigSaved: () => Promise<void>;
  showToast: (title: string, description?: string) => void;
}

const FIELD_INPUT =
  'mt-1 w-full border-b border-[#D4D0C8] bg-transparent py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]';

const CATEGORY_OPTIONS: { value: VideoCategory; label: string }[] = [
  { value: 'signature-abaya', label: 'Signature Abaya' },
  { value: 'hand-embroidery', label: 'Hand Embroidery' },
  { value: 'crystal-lace', label: 'Crystal Lace Abayas' },
  { value: 'occasion-abaya', label: 'Evening Occasion Abayas' },
  { value: 'bridal-abaya', label: 'Bridal Abayas' },
  { value: 'craftsmanship', label: 'Behind Craftsmanship' },
  { value: 'bespoke', label: 'Bespoke Abaya Experience' },
];

export function AdminVideoManager({
  adminToken,
  onConfigSaved,
  showToast,
}: AdminVideoManagerProps) {
  const [draft, setDraft] = useState<VideoShowcaseSnapshot>(DEFAULT_VIDEO_SHOWCASE);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);

  const loadAdminList = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/videos/admin/list', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        config?: VideoShowcaseSnapshot;
      };
      if (data.ok && data.config) {
        setDraft(data.config);
      }
    } catch {
      // Ignore offline errors
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    void loadAdminList();
  }, [loadAdminList]);

  const uploadBinary = async (
    file: File,
    kind: 'video' | 'image',
    targetKey: string
  ): Promise<{ url: string; mimeType: string } | null> => {
    setUploadingTarget(targetKey);
    try {
      const buffer = await file.arrayBuffer();
      const res = await fetch('/api/videos/admin/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'x-upload-kind': kind,
          'Content-Type': file.type || 'application/octet-stream',
        },
        body: buffer,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        mimeType?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.url) {
        showToast('Upload failed', data.error || 'Unsupported file or size limit exceeded.');
        return null;
      }
      showToast(kind === 'video' ? 'Video uploaded' : 'Thumbnail uploaded');
      return { url: data.url, mimeType: data.mimeType || '' };
    } catch {
      showToast('Upload error', 'Could not reach Atelier server.');
      return null;
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const normalizedItems = draft.items.map((item, idx) => ({
        ...item,
        displayOrder: idx + 1,
        number: String(idx + 1).padStart(2, '0'),
      }));
      const res = await fetch('/api/videos/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          hero: draft.hero,
          craftsmanship: draft.craftsmanship,
          items: normalizedItems,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        config?: VideoShowcaseSnapshot;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showToast('Could not save video showcase', data.error);
        return;
      }
      if (data.config) {
        setDraft(data.config);
      }
      await onConfigSaved();
      showToast('Video showcase settings published');
    } catch {
      showToast('Error connecting to server');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSlot = async () => {
    try {
      const res = await fetch('/api/videos/admin/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          category: 'signature-abaya',
          title: {
            en: 'New Editorial Chapter (Editable Slot)',
            ar: 'فصل تحريري جديد (قابل للتعديل)',
          },
          subtitle: {
            en: 'Campaign Shoot Placeholder · Ready for Upload',
            ar: 'مساحة مخصّصة لرفع فيديو الحملة',
          },
          description: {
            en: 'Upload an MP4 or WebM couture film and custom poster image in Admin Studio.',
            ar: 'ارفعي ملف فيديو MP4 أو WebM وصورة غلاف من لوحة الإدارة.',
          },
          isPlaceholder: true,
          enabled: true,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: ShowcaseVideoItem;
      };
      if (res.ok && data.ok && data.item) {
        setDraft((prev) => ({
          ...prev,
          items: [...prev.items, data.item!],
        }));
        await onConfigSaved();
        showToast('Editable film placeholder added');
      }
    } catch {
      showToast('Could not add new video slot');
    }
  };

  const handleDeleteSlot = async (id: string) => {
    try {
      const res = await fetch(`/api/videos/admin/items/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        showToast('Could not delete film slot');
        return;
      }
      setDraft((prev) => {
        const nextItems = prev.items
          .filter((item) => item.id !== id)
          .map((item, idx) => ({
            ...item,
            displayOrder: idx + 1,
            number: String(idx + 1).padStart(2, '0'),
          }));
        return {
          ...prev,
          hero:
            prev.hero.selectedVideoId === id
              ? { ...prev.hero, selectedVideoId: 'campaign-default' }
              : prev.hero,
          items: nextItems,
        };
      });
      await onConfigSaved();
      showToast('Film slot removed');
    } catch {
      showToast('Could not remove film slot');
    }
  };

  const moveItem = (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= draft.items.length) return;
    setDraft((prev) => {
      const next = [...prev.items];
      const [picked] = next.splice(idx, 1);
      next.splice(targetIdx, 0, picked);
      return {
        ...prev,
        items: next.map((item, orderIdx) => ({
          ...item,
          displayOrder: orderIdx + 1,
          number: String(orderIdx + 1).padStart(2, '0'),
        })),
      };
    });
  };

  const updateItem = (id: string, patch: Partial<ShowcaseVideoItem>) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  return (
    <section className="mx-auto max-w-5xl px-6 pb-16">
      <div className="border border-[#C2A477]/60 bg-[#F8F4EC] p-8 md:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-5">
          <div>
            <p className="eyebrow text-[#594630]">Cinematic Film &amp; Media CMS</p>
            <h2 className="mt-2 font-display text-3xl text-[#14120F]">
              Video Showcase &amp; Campaign Manager
            </h2>
            <p className="mt-1 text-xs text-[#594630]">
              Upload MP4/WebM films and JPG/PNG/WebP thumbnails, choose the Homepage Hero campaign video, and manage “The World of Maison Shamima” chapters.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void loadAdminList()}
              disabled={loading}
              className="eyebrow inline-flex items-center gap-1.5 border border-[#D4D0C8] px-3.5 py-2 text-[0.6rem] text-[#594630] hover:border-[#14120F] hover:text-[#14120F] cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Sync
            </button>
            <button
              type="button"
              onClick={() => void handleSaveAll()}
              disabled={saving}
              className={luxButtonClass('dark')}
            >
              {saving ? 'Publishing…' : 'Save Video Settings'}
            </button>
          </div>
        </div>

        {/* 1. Homepage Hero Video Controls */}
        <div className="mt-8 border border-[#E8DCC8] bg-white/65 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Film className="h-4 w-4 text-[#806747]" />
              <h3 className="font-display text-2xl text-[#14120F]">
                Homepage Hero Campaign Film
              </h3>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#14120F] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.hero.enabled}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, enabled: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#14120F]"
              />
              <span>Enable Hero Autoplay Video</span>
            </label>
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <label className="block text-xs text-[#14120F]">
              <span className="eyebrow block text-[0.58rem] text-[#594630]">
                Select Homepage Hero Video Source
              </span>
              <select
                value={draft.hero.selectedVideoId}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, selectedVideoId: e.target.value },
                  }))
                }
                className={FIELD_INPUT}
              >
                <option value="campaign-default">
                  Default Dedicated Desktop &amp; Mobile Campaign Films
                </option>
                {draft.items.map((item) => (
                  <option key={item.id} value={item.id}>
                    Chapter {item.number} — {item.title.en}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs text-[#14120F]">
              <span className="eyebrow block text-[0.58rem] text-[#594630]">
                Campaign Tagline
              </span>
              <input
                type="text"
                value={draft.hero.tagline}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, tagline: e.target.value },
                  }))
                }
                className={FIELD_INPUT}
              />
            </label>

            {/* Desktop Video Upload & Replace */}
            <div className="border border-[#E8DCC8] bg-[#F8F4EC]/70 p-4 text-xs">
              <p className="eyebrow text-[0.58rem] text-[#594630]">
                Desktop Widescreen Film (.mp4 / .webm)
              </p>
              <p className="mt-1 truncate text-[0.7rem] text-[#594630]" dir="ltr">
                {draft.hero.desktopVideoUrl}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <label className="eyebrow inline-flex cursor-pointer items-center gap-1.5 border border-[#14120F] px-3 py-1.5 text-[0.58rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC]">
                  <Upload className="h-3 w-3" />
                  <span>
                    {uploadingTarget === 'hero-desktop-video'
                      ? 'Uploading…'
                      : 'Upload Desktop Video'}
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    className="sr-only"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const res = await uploadBinary(file, 'video', 'hero-desktop-video');
                      if (res) {
                        setDraft((prev) => ({
                          ...prev,
                          hero: {
                            ...prev.hero,
                            desktopVideoUrl: res.url,
                            desktopWebmUrl:
                              res.mimeType === 'video/webm' ? res.url : undefined,
                          },
                        }));
                      }
                    }}
                  />
                </label>

                <label className="eyebrow inline-flex cursor-pointer items-center gap-1.5 border border-[#C2A477] px-3 py-1.5 text-[0.58rem] text-[#594630] hover:border-[#14120F] hover:text-[#14120F]">
                  <ImageIcon className="h-3 w-3" />
                  <span>
                    {uploadingTarget === 'hero-desktop-poster'
                      ? 'Uploading…'
                      : 'Desktop Poster'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const res = await uploadBinary(file, 'image', 'hero-desktop-poster');
                      if (res) {
                        setDraft((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, desktopPosterUrl: res.url },
                        }));
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Mobile Video Upload & Replace */}
            <div className="border border-[#E8DCC8] bg-[#F8F4EC]/70 p-4 text-xs">
              <p className="eyebrow text-[0.58rem] text-[#594630]">
                Mobile Portrait Film (.mp4 / .webm)
              </p>
              <p className="mt-1 truncate text-[0.7rem] text-[#594630]" dir="ltr">
                {draft.hero.mobileVideoUrl}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <label className="eyebrow inline-flex cursor-pointer items-center gap-1.5 border border-[#14120F] px-3 py-1.5 text-[0.58rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC]">
                  <Upload className="h-3 w-3" />
                  <span>
                    {uploadingTarget === 'hero-mobile-video'
                      ? 'Uploading…'
                      : 'Upload Mobile Video'}
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    className="sr-only"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const res = await uploadBinary(file, 'video', 'hero-mobile-video');
                      if (res) {
                        setDraft((prev) => ({
                          ...prev,
                          hero: {
                            ...prev.hero,
                            mobileVideoUrl: res.url,
                            mobileWebmUrl:
                              res.mimeType === 'video/webm' ? res.url : undefined,
                          },
                        }));
                      }
                    }}
                  />
                </label>

                <label className="eyebrow inline-flex cursor-pointer items-center gap-1.5 border border-[#C2A477] px-3 py-1.5 text-[0.58rem] text-[#594630] hover:border-[#14120F] hover:text-[#14120F]">
                  <ImageIcon className="h-3 w-3" />
                  <span>
                    {uploadingTarget === 'hero-mobile-poster'
                      ? 'Uploading…'
                      : 'Mobile Poster'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const res = await uploadBinary(file, 'image', 'hero-mobile-poster');
                      if (res) {
                        setDraft((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, mobilePosterUrl: res.url },
                        }));
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Craftsmanship Storytelling Film Controls */}
        <div className="mt-6 border border-[#E8DCC8] bg-white/65 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-2xl text-[#14120F]">
              Craftsmanship Storytelling Film
            </h3>
            <label className="flex items-center gap-2 text-xs text-[#14120F] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.craftsmanship.enabled}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    craftsmanship: { ...prev.craftsmanship, enabled: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-[#14120F]"
              />
              <span>Show on Craftsmanship Page</span>
            </label>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="block text-xs text-[#14120F]">
              <span className="eyebrow block text-[0.58rem] text-[#594630]">
                Film Title (EN)
              </span>
              <input
                type="text"
                value={draft.craftsmanship.title.en}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    craftsmanship: {
                      ...prev.craftsmanship,
                      title: { ...prev.craftsmanship.title, en: e.target.value },
                    },
                  }))
                }
                className={FIELD_INPUT}
              />
            </label>

            <label className="block text-xs text-[#14120F]">
              <span className="eyebrow block text-[0.58rem] text-[#594630]">
                Film Title (AR)
              </span>
              <input
                type="text"
                dir="rtl"
                value={draft.craftsmanship.title.ar}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    craftsmanship: {
                      ...prev.craftsmanship,
                      title: { ...prev.craftsmanship.title, ar: e.target.value },
                    },
                  }))
                }
                className={FIELD_INPUT}
              />
            </label>

            <label className="block text-xs text-[#14120F] md:col-span-2">
              <span className="eyebrow block text-[0.58rem] text-[#594630]">
                Accessible Video Caption
              </span>
              <input
                type="text"
                value={draft.craftsmanship.captionText}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    craftsmanship: {
                      ...prev.craftsmanship,
                      captionText: e.target.value,
                    },
                  }))
                }
                className={FIELD_INPUT}
              />
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="eyebrow inline-flex cursor-pointer items-center gap-1.5 border border-[#14120F] px-3.5 py-2 text-[0.58rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC]">
              <Upload className="h-3.5 w-3.5" />
              <span>
                {uploadingTarget === 'craft-video'
                  ? 'Uploading…'
                  : 'Replace Craftsmanship Video'}
              </span>
              <input
                type="file"
                accept="video/mp4,video/webm"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const res = await uploadBinary(file, 'video', 'craft-video');
                  if (res) {
                    setDraft((prev) => ({
                      ...prev,
                      craftsmanship: {
                        ...prev.craftsmanship,
                        videoUrl: res.url,
                        webmUrl: res.mimeType === 'video/webm' ? res.url : undefined,
                      },
                    }));
                  }
                }}
              />
            </label>

            <label className="eyebrow inline-flex cursor-pointer items-center gap-1.5 border border-[#C2A477] px-3.5 py-2 text-[0.58rem] text-[#594630] hover:border-[#14120F] hover:text-[#14120F]">
              <ImageIcon className="h-3.5 w-3.5" />
              <span>
                {uploadingTarget === 'craft-poster'
                  ? 'Uploading…'
                  : 'Change Craftsmanship Thumbnail'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  const res = await uploadBinary(file, 'image', 'craft-poster');
                  if (res) {
                    setDraft((prev) => ({
                      ...prev,
                      craftsmanship: { ...prev.craftsmanship, posterUrl: res.url },
                    }));
                  }
                }}
              />
            </label>
          </div>
        </div>

        {/* 3. World of Maison Shamima Chapters & Editable Slots */}
        <div className="mt-6 border border-[#E8DCC8] bg-white/65 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8DCC8] pb-4">
            <div>
              <h3 className="font-display text-2xl text-[#14120F]">
                The World of Maison Shamima — Video Chapters ({draft.items.length})
              </h3>
              <p className="mt-1 text-xs text-[#594630]">
                Reorder, enable/disable, edit titles and captions, replace films/thumbnails, or add editable placeholder slots.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleAddSlot()}
              className="eyebrow inline-flex items-center gap-1.5 border border-[#14120F] px-4 py-2 text-[0.6rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Video Slot
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {draft.items.map((item, idx) => {
              const isHero = draft.hero.selectedVideoId === item.id;
              return (
                <details
                  key={item.id}
                  className="border border-[#D4D0C8] bg-[#F8F4EC]/75 p-4"
                >
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.posterUrl}
                        alt={item.title.en}
                        className="h-12 w-10 border border-[#C2A477]/40 object-cover"
                      />
                      <div>
                        <p className="font-display text-lg text-[#14120F]">
                          {String(idx + 1).padStart(2, '0')}. {item.title.en}
                        </p>
                        <p className="text-[0.68rem] text-[#594630]">
                          {item.enabled ? 'Visible' : 'Disabled'} ·{' '}
                          {item.isPlaceholder ? 'Editable Placeholder' : 'Active Film'} ·{' '}
                          {isHero ? 'Selected as Homepage Hero' : item.duration}
                        </p>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1.5"
                      onClick={(e) => e.preventDefault()}
                    >
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move up"
                        className="flex h-8 w-8 items-center justify-center border border-[#D4D0C8] text-[#14120F] disabled:opacity-35 hover:border-[#14120F] cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === draft.items.length - 1}
                        aria-label="Move down"
                        className="flex h-8 w-8 items-center justify-center border border-[#D4D0C8] text-[#14120F] disabled:opacity-35 hover:border-[#14120F] cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            hero: { ...prev.hero, selectedVideoId: item.id },
                          }))
                        }
                        className={`eyebrow border px-2.5 py-1.5 text-[0.55rem] cursor-pointer ${
                          isHero
                            ? 'border-[#C2A477] bg-[#C2A477] text-[#14120F]'
                            : 'border-[#D4D0C8] text-[#594630] hover:border-[#14120F] hover:text-[#14120F]'
                        }`}
                      >
                        {isHero ? 'Active Hero' : 'Set as Hero'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSlot(item.id)}
                        aria-label={`Delete ${item.title.en}`}
                        className="flex h-8 w-8 items-center justify-center border border-[#D4D0C8] text-[#8A2331] hover:border-[#8A2331] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </summary>

                  <div className="mt-5 grid gap-4 border-t border-[#E8DCC8] pt-4 md:grid-cols-2">
                    <label className="flex items-center gap-2 text-xs text-[#14120F] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={(e) => updateItem(item.id, { enabled: e.target.checked })}
                        className="h-4 w-4 accent-[#14120F]"
                      />
                      <span>Show Chapter on Website</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs text-[#14120F] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(item.isPlaceholder)}
                        onChange={(e) =>
                          updateItem(item.id, { isPlaceholder: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#14120F]"
                      />
                      <span>Mark as Editable Placeholder Slot</span>
                    </label>

                    <label className="block text-xs text-[#14120F]">
                      <span className="eyebrow block text-[0.58rem] text-[#594630]">
                        Title (English)
                      </span>
                      <input
                        type="text"
                        value={item.title.en}
                        onChange={(e) =>
                          updateItem(item.id, {
                            title: { ...item.title, en: e.target.value },
                          })
                        }
                        className={FIELD_INPUT}
                      />
                    </label>

                    <label className="block text-xs text-[#14120F]">
                      <span className="eyebrow block text-[0.58rem] text-[#594630]">
                        Title (Arabic)
                      </span>
                      <input
                        type="text"
                        dir="rtl"
                        value={item.title.ar}
                        onChange={(e) =>
                          updateItem(item.id, {
                            title: { ...item.title, ar: e.target.value },
                          })
                        }
                        className={FIELD_INPUT}
                      />
                    </label>

                    <label className="block text-xs text-[#14120F]">
                      <span className="eyebrow block text-[0.58rem] text-[#594630]">
                        Subtitle (English)
                      </span>
                      <input
                        type="text"
                        value={item.subtitle.en}
                        onChange={(e) =>
                          updateItem(item.id, {
                            subtitle: { ...item.subtitle, en: e.target.value },
                          })
                        }
                        className={FIELD_INPUT}
                      />
                    </label>

                    <label className="block text-xs text-[#14120F]">
                      <span className="eyebrow block text-[0.58rem] text-[#594630]">
                        Category
                      </span>
                      <select
                        value={item.category}
                        onChange={(e) =>
                          updateItem(item.id, {
                            category: e.target.value as VideoCategory,
                          })
                        }
                        className={FIELD_INPUT}
                      >
                        {CATEGORY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-xs text-[#14120F] md:col-span-2">
                      <span className="eyebrow block text-[0.58rem] text-[#594630]">
                        Description (English)
                      </span>
                      <input
                        type="text"
                        value={item.description.en}
                        onChange={(e) =>
                          updateItem(item.id, {
                            description: { ...item.description, en: e.target.value },
                          })
                        }
                        className={FIELD_INPUT}
                      />
                    </label>

                    <label className="block text-xs text-[#14120F]">
                      <span className="eyebrow block text-[0.58rem] text-[#594630]">
                        Accessible Video Caption
                      </span>
                      <input
                        type="text"
                        value={item.captionText}
                        onChange={(e) =>
                          updateItem(item.id, { captionText: e.target.value })
                        }
                        className={FIELD_INPUT}
                      />
                    </label>

                    <label className="block text-xs text-[#14120F]">
                      <span className="eyebrow block text-[0.58rem] text-[#594630]">
                        Collection Route Link
                      </span>
                      <input
                        type="text"
                        dir="ltr"
                        value={item.collectionLink}
                        onChange={(e) =>
                          updateItem(item.id, { collectionLink: e.target.value })
                        }
                        className={FIELD_INPUT}
                      />
                    </label>

                    <div className="flex flex-wrap items-center gap-3 md:col-span-2">
                      <label className="eyebrow inline-flex cursor-pointer items-center gap-1.5 border border-[#14120F] px-3 py-1.5 text-[0.58rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC]">
                        <Upload className="h-3 w-3" />
                        <span>
                          {uploadingTarget === `item-vid-${item.id}`
                            ? 'Uploading…'
                            : 'Upload / Replace Video'}
                        </span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="sr-only"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            const res = await uploadBinary(
                              file,
                              'video',
                              `item-vid-${item.id}`
                            );
                            if (res) {
                              updateItem(item.id, {
                                videoUrl: res.url,
                                webmUrl:
                                  res.mimeType === 'video/webm' ? res.url : undefined,
                                isPlaceholder: false,
                              });
                            }
                          }}
                        />
                      </label>

                      <label className="eyebrow inline-flex cursor-pointer items-center gap-1.5 border border-[#C2A477] px-3 py-1.5 text-[0.58rem] text-[#594630] hover:border-[#14120F] hover:text-[#14120F]">
                        <ImageIcon className="h-3 w-3" />
                        <span>
                          {uploadingTarget === `item-img-${item.id}`
                            ? 'Uploading…'
                            : 'Change Thumbnail'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            const res = await uploadBinary(
                              file,
                              'image',
                              `item-img-${item.id}`
                            );
                            if (res) {
                              updateItem(item.id, { posterUrl: res.url });
                            }
                          }}
                        />
                      </label>

                      <span className="truncate text-[0.68rem] text-[#594630]" dir="ltr">
                        {item.videoUrl || 'No video uploaded yet'}
                      </span>
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
