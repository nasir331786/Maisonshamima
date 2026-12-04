import React, { useCallback, useEffect, useState } from 'react';
import { Film, Globe, Image as ImageIcon, RefreshCw } from 'lucide-react';
import { COLLECTIONS, type CollectionSlug } from '../../data/catalog';
import {
  DEFAULT_WEBSITE_CONTENT,
  type WebsiteContentConfig,
} from '../../data/siteContent';
import { AdminVideoManager } from '../../components/AdminVideoManager';
import { adminFetch, uploadAdminMedia } from './AdminTypes';

interface AdminContentSectionProps {
  token: string;
  onContentSaved: () => Promise<void>;
  onVideoSaved: () => Promise<void>;
  showToast: (title: string, description?: string) => void;
}

const INPUT_CLASS =
  'mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]';

export function AdminContentSection({
  token,
  onContentSaved,
  onVideoSaved,
  showToast,
}: AdminContentSectionProps) {
  const [subTab, setSubTab] = useState<'website' | 'videos'>('website');
  const [draft, setDraft] = useState<WebsiteContentConfig>(DEFAULT_WEBSITE_CONTENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);

  const loadContent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{ ok: boolean; content: WebsiteContentConfig }>(
        '/api/admin/content',
        token
      );
      if (res.content) {
        setDraft(res.content);
      }
    } catch (err) {
      showToast('Could not load CMS copy', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [token, showToast]);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminFetch<{ ok: boolean; content: WebsiteContentConfig }>(
        '/api/admin/content',
        token,
        {
          method: 'PUT',
          body: JSON.stringify({ content: draft }),
        }
      );
      if (res.content) setDraft(res.content);
      await onContentSaved();
      showToast('Website content published live');
    } catch (err) {
      showToast('Save failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleHeroImageUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingHero(true);
    try {
      const res = await uploadAdminMedia(file, 'image', token);
      setDraft((prev) => ({
        ...prev,
        hero: { ...prev.hero, heroImage: res.url },
      }));
      showToast('Hero fallback image uploaded');
    } catch (err) {
      showToast('Upload failed', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingHero(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8DCC8] pb-5">
        <div>
          <p className="eyebrow text-[0.6rem] text-[#806747]">Live Storefront CMS</p>
          <h2 className="mt-1 font-display text-3xl text-[#14120F]">
            Website Content &amp; Campaign Media
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('website')}
            className={`eyebrow inline-flex items-center gap-1.5 border px-4 py-2 text-[0.58rem] cursor-pointer ${
              subTab === 'website'
                ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                : 'border-[#D4D0C8] bg-white text-[#594630]'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Editorial &amp; Banners
          </button>
          <button
            type="button"
            onClick={() => setSubTab('videos')}
            className={`eyebrow inline-flex items-center gap-1.5 border px-4 py-2 text-[0.58rem] cursor-pointer ${
              subTab === 'videos'
                ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                : 'border-[#D4D0C8] bg-white text-[#594630]'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            Videos &amp; Hero Reels
          </button>
        </div>
      </div>

      {subTab === 'videos' ? (
        <div className="-mx-6">
          <AdminVideoManager
            adminToken={token}
            onConfigSaved={onVideoSaved}
            showToast={showToast}
          />
        </div>
      ) : loading ? (
        <p className="py-12 text-center text-xs text-[#6E6254]">Loading website editorial copy…</p>
      ) : (
        <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
          {/* Announcement Bar */}
          <section className="border border-[#E8DCC8] bg-white p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFE7D8] pb-3">
              <h3 className="font-display text-2xl text-[#14120F]">Announcement Bar</h3>
              <button
                type="button"
                onClick={() => void loadContent()}
                className="eyebrow inline-flex items-center gap-1 text-[0.56rem] text-[#806747] cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Reload
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Top Bar Copy (English)
                </span>
                <input
                  type="text"
                  value={draft.announcementBar.en}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      announcementBar: { ...p.announcementBar, en: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Top Bar Copy (Arabic)
                </span>
                <input
                  type="text"
                  dir="rtl"
                  value={draft.announcementBar.ar}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      announcementBar: { ...p.announcementBar, ar: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </section>

          {/* Hero Section */}
          <section className="border border-[#E8DCC8] bg-white p-6 space-y-4">
            <h3 className="border-b border-[#EFE7D8] pb-3 font-display text-2xl text-[#14120F]">
              Homepage Hero Copy &amp; Fallback Image
            </h3>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Hero Headline (EN)</span>
                <input
                  type="text"
                  value={draft.hero.title.en}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, title: { ...p.hero.title, en: e.target.value } },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Hero Headline (AR)</span>
                <input
                  type="text"
                  dir="rtl"
                  value={draft.hero.title.ar}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, title: { ...p.hero.title, ar: e.target.value } },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Tagline Statement (EN)
                </span>
                <input
                  type="text"
                  value={draft.hero.statement.en}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: {
                        ...p.hero,
                        statement: { ...p.hero.statement, en: e.target.value },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Tagline Statement (AR)
                </span>
                <input
                  type="text"
                  dir="rtl"
                  value={draft.hero.statement.ar}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: {
                        ...p.hero,
                        statement: { ...p.hero.statement, ar: e.target.value },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Hero Narrative (EN)</span>
                <textarea
                  rows={2}
                  value={draft.hero.body.en}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, body: { ...p.hero.body, en: e.target.value } },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Hero Narrative (AR)</span>
                <textarea
                  rows={2}
                  dir="rtl"
                  value={draft.hero.body.ar}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, body: { ...p.hero.body, ar: e.target.value } },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <div className="md:col-span-2 flex flex-wrap items-center gap-4 border border-[#EFE7D8] bg-[#FAF7F2] p-4">
                <img
                  src={draft.hero.heroImage}
                  alt="Hero still"
                  className="h-16 w-24 border border-[#D4D0C8] object-cover"
                />
                <div className="flex-1 min-w-[200px]">
                  <p className="eyebrow text-[0.56rem] text-[#594630]">Hero Fallback Image Path</p>
                  <input
                    type="text"
                    value={draft.hero.heroImage}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, hero: { ...p.hero, heroImage: e.target.value } }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <label className="eyebrow inline-flex cursor-pointer items-center gap-1.5 border border-[#14120F] bg-white px-4 py-2 text-[0.58rem] text-[#14120F]">
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>{uploadingHero ? 'Uploading…' : 'Upload Hero Image'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      void handleHeroImageUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Promotional Banner & Featured Collection */}
          <section className="border border-[#E8DCC8] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE7D8] pb-3">
              <h3 className="font-display text-2xl text-[#14120F]">
                Promotional Banner &amp; Featured Edit
              </h3>
              <label className="flex items-center gap-2 text-xs font-medium text-[#14120F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.promotionalBanner.enabled}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      promotionalBanner: { ...p.promotionalBanner, enabled: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-[#14120F]"
                />
                Show Promotional Banner on Homepage
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Banner Headline (EN)</span>
                <input
                  type="text"
                  value={draft.promotionalBanner.headline.en}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      promotionalBanner: {
                        ...p.promotionalBanner,
                        headline: { ...p.promotionalBanner.headline, en: e.target.value },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Banner Headline (AR)</span>
                <input
                  type="text"
                  dir="rtl"
                  value={draft.promotionalBanner.headline.ar}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      promotionalBanner: {
                        ...p.promotionalBanner,
                        headline: { ...p.promotionalBanner.headline, ar: e.target.value },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Featured Collection
                </span>
                <select
                  value={draft.featuredCollection.slug}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      featuredCollection: {
                        ...p.featuredCollection,
                        slug: e.target.value as CollectionSlug,
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                >
                  {COLLECTIONS.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name.en}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Featured Section Title (EN)
                </span>
                <input
                  type="text"
                  value={draft.featuredCollection.title.en}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      featuredCollection: {
                        ...p.featuredCollection,
                        title: { ...p.featuredCollection.title, en: e.target.value },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </section>

          {/* Our Story Editorial Copy */}
          <section className="border border-[#E8DCC8] bg-white p-6 space-y-4">
            <h3 className="border-b border-[#EFE7D8] pb-3 font-display text-2xl text-[#14120F]">
              Our Story Page Copy
            </h3>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Story Headline (EN)</span>
                <input
                  type="text"
                  value={draft.storyContent.headline.en}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      storyContent: {
                        ...p.storyContent,
                        headline: { ...p.storyContent.headline, en: e.target.value },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Story Headline (AR)</span>
                <input
                  type="text"
                  dir="rtl"
                  value={draft.storyContent.headline.ar}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      storyContent: {
                        ...p.storyContent,
                        headline: { ...p.storyContent.headline, ar: e.target.value },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block md:col-span-2">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Atelier Intro Paragraph (EN)
                </span>
                <textarea
                  rows={2}
                  value={draft.storyContent.intro.en}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      storyContent: {
                        ...p.storyContent,
                        intro: { ...p.storyContent.intro, en: e.target.value },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block md:col-span-2">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Maison Quote (EN)</span>
                <input
                  type="text"
                  value={draft.storyContent.quote.en}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      storyContent: {
                        ...p.storyContent,
                        quote: { ...p.storyContent.quote, en: e.target.value },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </section>

          {/* Contact, WhatsApp & Footer */}
          <section className="border border-[#E8DCC8] bg-white p-6 space-y-4">
            <h3 className="border-b border-[#EFE7D8] pb-3 font-display text-2xl text-[#14120F]">
              Contact Details, Social Links &amp; Footer
            </h3>
            <div className="grid gap-4 md:grid-cols-3">
              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Concierge Email</span>
                <input
                  type="email"
                  value={draft.contactDetails.email}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      contactDetails: { ...p.contactDetails, email: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  WhatsApp Digits (no +)
                </span>
                <input
                  type="text"
                  value={draft.contactDetails.whatsappNumber}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      contactDetails: { ...p.contactDetails, whatsappNumber: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  WhatsApp Display Phone
                </span>
                <input
                  type="text"
                  value={draft.contactDetails.whatsappDisplay}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      contactDetails: { ...p.contactDetails, whatsappDisplay: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Instagram URL</span>
                <input
                  type="url"
                  value={draft.contactDetails.instagramUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      contactDetails: { ...p.contactDetails, instagramUrl: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">TikTok URL</span>
                <input
                  type="url"
                  value={draft.contactDetails.tiktokUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      contactDetails: { ...p.contactDetails, tiktokUrl: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Pinterest URL</span>
                <input
                  type="url"
                  value={draft.contactDetails.pinterestUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      contactDetails: { ...p.contactDetails, pinterestUrl: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>

              <label className="block md:col-span-3">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Footer Tagline (EN)</span>
                <input
                  type="text"
                  value={draft.footerContent.tagline.en}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      footerContent: {
                        ...p.footerContent,
                        tagline: { ...p.footerContent.tagline, en: e.target.value },
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="eyebrow border border-[#14120F] bg-[#14120F] px-8 py-3 text-[0.62rem] text-[#F8F4EC] hover:bg-[#2B251F] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Publishing Changes…' : 'Publish Website Content Live'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
