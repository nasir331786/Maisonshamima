import React, { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  Edit3,
  Film,
  Image as ImageIcon,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ABAYA_SIZES,
  COLLECTIONS,
  COLOUR_FAMILIES,
  CURRENCIES,
  type CollectionSlug,
  type CurrencyCode,
  type FabricSwatchOption,
  type Product,
  type ProductStatus,
} from '../../data/catalog';
import {
  adminFetch,
  formatUsd,
  uploadAdminMedia,
  type AdminRole,
} from './AdminTypes';

interface AdminProductsSectionProps {
  token: string;
  role: AdminRole;
  onCatalogMutated: () => Promise<void>;
  showToast: (title: string, description?: string) => void;
}

interface ProductFormState {
  id?: string;
  name: string;
  slug: string;
  sku: string;
  category: CollectionSlug;
  description: string;
  regularPrice: string;
  salePrice: string;
  currencyCode: CurrencyCode;
  colour: string;
  fabric: string;
  embroideryDetails: string;
  highlight: string;
  shipping: string;
  returns: string;
  leadTimeNote: string;
  availability: 'Made to Order' | 'Ready for Atelier Dispatch';
  stockQty: string;
  lowStockThreshold: string;
  status: ProductStatus;
  sizes: string[];
  badges: ('New' | 'Bestseller' | 'Exclusive')[];
  isFeatured: boolean;
  images: string[];
  videoUrl: string;
  videoPoster: string;
  fabricSwatches: FabricSwatchOption[];
  seoTitle: string;
  seoDescription: string;
  imageAlt: string;
}

const INPUT_CLASS =
  'mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]';

const EMPTY_FORM = (): ProductFormState => ({
  name: '',
  slug: '',
  sku: '',
  category: 'handbeaded',
  description: '',
  regularPrice: '380',
  salePrice: '',
  currencyCode: 'USD',
  colour: 'Midnight Obsidian',
  fabric: 'Pure Korean Nida Silk & Hand-Applied Glass Beadwork',
  embroideryDetails: 'Signature Maison Shamima hand-applied beadwork along sleeves and hem.',
  highlight: 'Hand-embellished luxury abaya with coordinated silk sheila',
  shipping: 'Complimentary express international courier dispatch.',
  returns: 'Made-to-order and bespoke atelier quality assurances apply.',
  leadTimeNote: 'Dispatched within 5–10 business days with insured global courier.',
  availability: 'Made to Order',
  stockQty: '10',
  lowStockThreshold: '3',
  status: 'active',
  sizes: ABAYA_SIZES.map((s) => s.code),
  badges: ['New'],
  isFeatured: false,
  images: [],
  videoUrl: '',
  videoPoster: '',
  fabricSwatches: [
    {
      name: 'Midnight Obsidian',
      hex: '#14120F',
      family: 'Classic Neutrals',
      matchingImageIndexes: [0],
      availability: 'photographed',
    },
  ],
  seoTitle: '',
  seoDescription: '',
  imageAlt: '',
});

function productToForm(p: Product): ProductFormState {
  const regular = p.regularPrice ?? p.price ?? 0;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku || '',
    category: p.category,
    description: p.description,
    regularPrice: String(regular),
    salePrice: p.salePrice && p.salePrice > 0 ? String(p.salePrice) : '',
    currencyCode: p.currencyCode || 'USD',
    colour: p.colour || 'Midnight Obsidian',
    fabric: p.fabric || '',
    embroideryDetails: p.embroideryDetails || p.details?.[0] || '',
    highlight: p.highlight || '',
    shipping: p.shipping || '',
    returns: p.returns || '',
    leadTimeNote: p.leadTimeNote || '',
    availability: p.availability || 'Made to Order',
    stockQty: String(p.stockQty ?? 0),
    lowStockThreshold: String(p.lowStockThreshold ?? 3),
    status: p.status || 'active',
    sizes:
      p.sizes && p.sizes.length > 0 ? [...p.sizes] : ABAYA_SIZES.map((s) => s.code),
    badges: [...(p.badges || [])],
    isFeatured: Boolean(p.isFeatured),
    images: [...(p.images || [])],
    videoUrl: p.videoUrl || '',
    videoPoster: p.videoPoster || '',
    fabricSwatches:
      p.fabricSwatches && p.fabricSwatches.length > 0
        ? p.fabricSwatches.map((s) => ({ ...s }))
        : EMPTY_FORM().fabricSwatches,
    seoTitle: p.seoTitle || '',
    seoDescription: p.seoDescription || '',
    imageAlt: p.imageAlt || '',
  };
}

export function AdminProductsSection({
  token,
  role,
  onCatalogMutated,
  showToast,
}: AdminProductsSectionProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newSwatchName, setNewSwatchName] = useState('');
  const [newSwatchHex, setNewSwatchHex] = useState('#14120F');
  const [newSwatchFamily, setNewSwatchFamily] =
    useState<FabricSwatchOption['family']>('Classic Neutrals');

  const canMutate = role === 'super_admin' || role === 'manager';
  const canPermanentDelete = role === 'super_admin';

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{ ok: boolean; products: Product[] }>(
        '/api/admin/products',
        token
      );
      setProducts(res.products || []);
    } catch (err) {
      showToast(
        'Could not load abaya catalogue',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setLoading(false);
    }
  }, [token, showToast]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const openCreateModal = () => {
    setForm(EMPTY_FORM());
    setDrawerOpen(true);
  };

  const openEditModal = (product: Product) => {
    setForm(productToForm(product));
    setDrawerOpen(true);
  };

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadAdminMedia(file, 'image', token);
        uploadedUrls.push(res.url);
      }
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls].slice(0, 12),
      }));
      showToast(`${uploadedUrls.length} image(s) uploaded`);
    } catch (err) {
      showToast('Image upload failed', err instanceof Error ? err.message : undefined);
    } finally {
      setUploading(false);
    }
  };

  const handleVideoUpload = async (
    file: File | undefined,
    target: 'videoUrl' | 'videoPoster'
  ) => {
    if (!file) return;
    setUploading(true);
    try {
      const kind = target === 'videoUrl' ? 'video' : 'image';
      const res = await uploadAdminMedia(file, kind, token);
      setForm((prev) => ({ ...prev, [target]: res.url }));
      showToast(target === 'videoUrl' ? 'Product video uploaded' : 'Video poster uploaded');
    } catch (err) {
      showToast('Upload failed', err instanceof Error ? err.message : undefined);
    } finally {
      setUploading(false);
    }
  };

  const toggleSize = (code: string) => {
    setForm((prev) => {
      const exists = prev.sizes.includes(code);
      const next = exists ? prev.sizes.filter((s) => s !== code) : [...prev.sizes, code];
      return { ...prev, sizes: next.length > 0 ? next : [code] };
    });
  };

  const toggleBadge = (badge: 'New' | 'Bestseller' | 'Exclusive') => {
    setForm((prev) => {
      const exists = prev.badges.includes(badge);
      return {
        ...prev,
        badges: exists ? prev.badges.filter((b) => b !== badge) : [...prev.badges, badge],
      };
    });
  };

  const addSwatch = () => {
    const cleanName = newSwatchName.trim();
    if (!cleanName) return;
    const cleanHex = /^#[0-9A-Fa-f]{6}$/.test(newSwatchHex.trim())
      ? newSwatchHex.trim().toUpperCase()
      : '#14120F';
    setForm((prev) => ({
      ...prev,
      fabricSwatches: [
        ...prev.fabricSwatches,
        {
          name: cleanName,
          hex: cleanHex,
          family: newSwatchFamily,
          matchingImageIndexes: prev.fabricSwatches.length === 0 ? [0] : [],
          availability: prev.fabricSwatches.length === 0 ? 'photographed' : 'made-to-order',
        },
      ],
    }));
    setNewSwatchName('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canMutate) return;

    const regularNum = Number(form.regularPrice);
    const saleNum = form.salePrice.trim() ? Number(form.salePrice) : null;
    if (!Number.isFinite(regularNum) || regularNum <= 0) {
      showToast('Invalid price', 'Regular price must be greater than zero.');
      return;
    }
    if (saleNum !== null && (!Number.isFinite(saleNum) || saleNum >= regularNum)) {
      showToast('Invalid sale price', 'Sale price must be strictly lower than regular price.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        sku: form.sku.trim() || undefined,
        category: form.category,
        description: form.description.trim(),
        regularPrice: regularNum,
        salePrice: saleNum,
        currencyCode: form.currencyCode,
        colour: form.colour.trim() || 'Midnight Obsidian',
        fabric: form.fabric.trim(),
        embroideryDetails: form.embroideryDetails.trim(),
        highlight: form.highlight.trim(),
        shipping: form.shipping.trim(),
        returns: form.returns.trim(),
        leadTimeNote: form.leadTimeNote.trim(),
        availability: form.availability,
        stockQty: Math.max(0, Math.round(Number(form.stockQty) || 0)),
        lowStockThreshold: Math.max(0, Math.round(Number(form.lowStockThreshold) || 3)),
        status: form.status,
        sizes: form.sizes,
        badges: form.badges,
        isFeatured: form.isFeatured,
        isExclusive: form.badges.includes('Exclusive'),
        images: form.images,
        videoUrl: form.videoUrl.trim(),
        videoPoster: form.videoPoster.trim(),
        fabricSwatches: form.fabricSwatches,
        seoTitle: form.seoTitle.trim(),
        seoDescription: form.seoDescription.trim(),
        imageAlt: form.imageAlt.trim(),
      };

      if (form.id) {
        await adminFetch(`/api/admin/products/${encodeURIComponent(form.id)}`, token, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Abaya updated & synced live');
      } else {
        await adminFetch('/api/admin/products', token, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('New abaya published to catalogue');
      }

      setDrawerOpen(false);
      await Promise.all([loadProducts(), onCatalogMutated()]);
    } catch (err) {
      showToast('Could not save abaya', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveOrDelete = async (product: Product, permanent: boolean) => {
    if (!product.id) return;
    if (permanent && !canPermanentDelete) return;
    try {
      await adminFetch(
        `/api/admin/products/${encodeURIComponent(product.id)}?archive=${
          permanent ? 'false' : 'true'
        }`,
        token,
        { method: 'DELETE' }
      );
      showToast(permanent ? 'Abaya permanently deleted' : 'Abaya archived');
      await Promise.all([loadProducts(), onCatalogMutated()]);
    } catch (err) {
      showToast('Action failed', err instanceof Error ? err.message : undefined);
    }
  };

  const filtered = products.filter((p) => {
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && (p.status || 'active') !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${p.name} ${p.sku || ''} ${p.slug} ${p.colour}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8DCC8] pb-5">
        <div>
          <p className="eyebrow text-[0.6rem] text-[#806747]">Abaya-Only Couture Catalogue</p>
          <h2 className="mt-1 font-display text-3xl text-[#14120F]">
            Product Management ({filtered.length})
          </h2>
        </div>

        {canMutate && (
          <button
            type="button"
            onClick={openCreateModal}
            className="eyebrow inline-flex items-center gap-2 border border-[#14120F] bg-[#14120F] px-5 py-2.5 text-[0.6rem] text-[#F8F4EC] hover:bg-[#2B251F] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-[#C2A477]" />
            Add New Abaya
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="grid gap-3 border border-[#E8DCC8] bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#806747]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search abaya name, SKU, or shade..."
            className="w-full border border-[#D4D0C8] bg-white py-2 pl-9 pr-3 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by abaya category"
          className="border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
        >
          <option value="all">All Abaya Collections</option>
          {COLLECTIONS.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name.en}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by product status"
          className="border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="out_of_stock">Out of Stock</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="border border-[#E8DCC8] bg-white overflow-x-auto">
        {loading ? (
          <p className="py-12 text-center text-xs text-[#6E6254]">Loading atelier catalogue…</p>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-xs text-[#6E6254]">
            No abayas match your current filters.
          </p>
        ) : (
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E8DCC8] bg-[#FAF7F2] text-[0.58rem] uppercase tracking-[0.18em] text-[#806747]">
                <th className="px-4 py-3 font-medium">Creation</th>
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Pricing</th>
                <th className="px-4 py-3 font-medium">Stock</th>
                <th className="px-4 py-3 font-medium">Status &amp; Badges</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7D8]">
              {filtered.map((prod) => {
                const regPrice = prod.regularPrice ?? prod.price;
                const hasSale = prod.salePrice && prod.salePrice > 0 && prod.salePrice < regPrice;
                const st = prod.status || 'active';
                return (
                  <tr key={prod.id || prod.slug} className="hover:bg-[#FAF7F2]/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={prod.images[0] || '/assets/products/queen-mother-lace-abaya-set.jpg'}
                          alt={prod.imageAlt || prod.name}
                          className="h-14 w-11 shrink-0 border border-[#E8DCC8] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 font-medium text-[#14120F]">
                            {prod.isFeatured && (
                              <Star className="h-3 w-3 shrink-0 fill-[#C2A477] text-[#C2A477]" />
                            )}
                            <span className="truncate">{prod.name}</span>
                          </p>
                          <p className="mt-0.5 text-[0.66rem] text-[#6E6254]">
                            {prod.colour} · {prod.fabricSwatches.length} shades
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#594630]">{prod.sku || '—'}</td>
                    <td className="px-4 py-3 capitalize text-[#594630]">
                      {prod.category.replace(/-/g, ' ')}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {hasSale ? (
                        <div>
                          <span className="font-medium text-[#14120F]">
                            {formatUsd(prod.salePrice!)}
                          </span>{' '}
                          <span className="text-[0.65rem] text-[#8E7F6B] line-through">
                            {formatUsd(regPrice)}
                          </span>
                        </div>
                      ) : (
                        <span className="font-medium text-[#14120F]">{formatUsd(regPrice)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span
                        className={
                          (prod.stockQty ?? 0) <= (prod.lowStockThreshold ?? 3)
                            ? 'font-medium text-[#8A2331]'
                            : 'text-[#14120F]'
                        }
                      >
                        {prod.stockQty ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`border px-2 py-0.5 text-[0.58rem] uppercase tracking-[0.12em] ${
                            st === 'active'
                              ? 'border-[#14120F] text-[#14120F]'
                              : st === 'out_of_stock'
                                ? 'border-[#9E3B46] text-[#8A2331]'
                                : 'border-[#D4D0C8] text-[#6E6254]'
                          }`}
                        >
                          {st.replace(/_/g, ' ')}
                        </span>
                        {prod.badges.map((b) => (
                          <span
                            key={b}
                            className="border border-[#C2A477] px-1.5 py-0.5 text-[0.55rem] uppercase tracking-[0.1em] text-[#594630]"
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canMutate ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(prod)}
                            aria-label={`Edit ${prod.name}`}
                            className="inline-flex items-center gap-1 border border-[#D4D0C8] px-2.5 py-1.5 text-[0.6rem] text-[#14120F] hover:border-[#14120F] cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" />
                            Edit
                          </button>
                          {st !== 'archived' && (
                            <button
                              type="button"
                              onClick={() => void handleArchiveOrDelete(prod, false)}
                              title="Archive product"
                              aria-label={`Archive ${prod.name}`}
                              className="border border-[#D4D0C8] p-1.5 text-[#594630] hover:border-[#14120F] cursor-pointer"
                            >
                              <Archive className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canPermanentDelete && (
                            <button
                              type="button"
                              onClick={() => void handleArchiveOrDelete(prod, true)}
                              title="Permanently delete"
                              aria-label={`Delete ${prod.name}`}
                              className="border border-[#D4D0C8] p-1.5 text-[#8A2331] hover:border-[#8A2331] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-[0.65rem] text-[#8E7F6B]">View Only</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Product Create / Edit Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#14120F]/65">
          <div className="h-full w-full max-w-3xl overflow-y-auto bg-[#F8F4EC] text-[#14120F] border-l border-[#C2A477] p-6 md:p-8">
            <div className="flex items-center justify-between border-b border-[#E8DCC8] pb-4">
              <div>
                <p className="eyebrow text-[0.58rem] text-[#806747]">
                  {form.id ? 'Edit Abaya Listing' : 'Create New Abaya'}
                </p>
                <h3 className="mt-1 font-display text-2xl text-[#14120F]">
                  {form.name || 'New Luxury Abaya'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close product editor"
                className="border border-[#D4D0C8] p-2 text-[#14120F] hover:border-[#14120F] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="mt-6 space-y-6">
              {/* Basic Information */}
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block md:col-span-2">
                  <span className="eyebrow text-[0.58rem] text-[#594630]">Abaya Name *</span>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Nocturne Crystal Beaded Abaya"
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block">
                  <span className="eyebrow text-[0.58rem] text-[#594630]">Abaya Collection *</span>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, category: e.target.value as CollectionSlug }))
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
                  <span className="eyebrow text-[0.58rem] text-[#594630]">SKU</span>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                    placeholder="Auto-generated if left blank"
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block">
                  <span className="eyebrow text-[0.58rem] text-[#594630]">URL Slug</span>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    placeholder="Auto-generated from name if blank"
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block">
                  <span className="eyebrow text-[0.58rem] text-[#594630]">Status</span>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as ProductStatus }))
                    }
                    className={INPUT_CLASS}
                  >
                    <option value="active">Active (Live on Website)</option>
                    <option value="draft">Draft (Hidden)</option>
                    <option value="out_of_stock">Out of Stock</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>

                <label className="block md:col-span-2">
                  <span className="eyebrow text-[0.58rem] text-[#594630]">Description</span>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>

              {/* Pricing & Inventory */}
              <div className="border border-[#E8DCC8] bg-white p-4">
                <p className="eyebrow text-[0.58rem] text-[#806747]">
                  Pricing, Stock &amp; Dispatch
                </p>
                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  <label className="block">
                    <span className="eyebrow text-[0.56rem] text-[#594630]">
                      Regular Price (USD) *
                    </span>
                    <input
                      type="number"
                      min={1}
                      step="1"
                      required
                      value={form.regularPrice}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, regularPrice: e.target.value }))
                      }
                      className={INPUT_CLASS}
                    />
                  </label>

                  <label className="block">
                    <span className="eyebrow text-[0.56rem] text-[#594630]">
                      Sale Price (Optional)
                    </span>
                    <input
                      type="number"
                      min={1}
                      step="1"
                      value={form.salePrice}
                      onChange={(e) => setForm((f) => ({ ...f, salePrice: e.target.value }))}
                      placeholder="Leave empty for regular"
                      className={INPUT_CLASS}
                    />
                  </label>

                  <label className="block">
                    <span className="eyebrow text-[0.56rem] text-[#594630]">
                      Base Currency
                    </span>
                    <select
                      value={form.currencyCode}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          currencyCode: e.target.value as CurrencyCode,
                        }))
                      }
                      className={INPUT_CLASS}
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} ({c.symbol})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="eyebrow text-[0.56rem] text-[#594630]">
                      Stock Quantity
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={form.stockQty}
                      onChange={(e) => setForm((f) => ({ ...f, stockQty: e.target.value }))}
                      className={INPUT_CLASS}
                    />
                  </label>

                  <label className="block">
                    <span className="eyebrow text-[0.56rem] text-[#594630]">
                      Low-Stock Threshold
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={form.lowStockThreshold}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, lowStockThreshold: e.target.value }))
                      }
                      className={INPUT_CLASS}
                    />
                  </label>

                  <label className="block">
                    <span className="eyebrow text-[0.56rem] text-[#594630]">
                      Atelier Availability
                    </span>
                    <select
                      value={form.availability}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          availability: e.target.value as
                            | 'Made to Order'
                            | 'Ready for Atelier Dispatch',
                        }))
                      }
                      className={INPUT_CLASS}
                    >
                      <option value="Made to Order">Made to Order</option>
                      <option value="Ready for Atelier Dispatch">
                        Ready for Atelier Dispatch
                      </option>
                    </select>
                  </label>
                </div>
              </div>

              {/* Sizes, Badges, Featured */}
              <div className="border border-[#E8DCC8] bg-white p-4 space-y-4">
                <div>
                  <span className="eyebrow block text-[0.58rem] text-[#806747]">
                    Available Paired Abaya Sizes
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ABAYA_SIZES.map((sz) => {
                      const active = form.sizes.includes(sz.code);
                      return (
                        <button
                          key={sz.code}
                          type="button"
                          onClick={() => toggleSize(sz.code)}
                          className={`border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                            active
                              ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                              : 'border-[#D4D0C8] text-[#594630]'
                          }`}
                        >
                          {sz.code}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EFE7D8] pt-3">
                  <div>
                    <span className="eyebrow block text-[0.58rem] text-[#806747]">Badges</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(['New', 'Bestseller', 'Exclusive'] as const).map((badge) => {
                        const active = form.badges.includes(badge);
                        return (
                          <button
                            key={badge}
                            type="button"
                            onClick={() => toggleBadge(badge)}
                            className={`border px-3 py-1 text-[0.65rem] uppercase tracking-[0.14em] cursor-pointer ${
                              active
                                ? 'border-[#C2A477] bg-[#C2A477] text-[#14120F]'
                                : 'border-[#D4D0C8] text-[#594630]'
                            }`}
                          >
                            {badge}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-[#14120F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, isFeatured: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#14120F]"
                    />
                    Feature on Maison Homepage
                  </label>
                </div>
              </div>

              {/* Fabric, Embroidery & Shade Swatches */}
              <div className="border border-[#E8DCC8] bg-white p-4 space-y-4">
                <p className="eyebrow text-[0.58rem] text-[#806747]">
                  Fabric, Craftsmanship &amp; Shade Chart
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="block">
                    <span className="eyebrow text-[0.56rem] text-[#594630]">
                      Primary Shade Name
                    </span>
                    <input
                      type="text"
                      value={form.colour}
                      onChange={(e) => setForm((f) => ({ ...f, colour: e.target.value }))}
                      className={INPUT_CLASS}
                    />
                  </label>

                  <label className="block">
                    <span className="eyebrow text-[0.56rem] text-[#594630]">Fabric</span>
                    <input
                      type="text"
                      value={form.fabric}
                      onChange={(e) => setForm((f) => ({ ...f, fabric: e.target.value }))}
                      className={INPUT_CLASS}
                    />
                  </label>

                  <label className="block md:col-span-2">
                    <span className="eyebrow text-[0.56rem] text-[#594630]">
                      Embroidery &amp; Beadwork Details
                    </span>
                    <input
                      type="text"
                      value={form.embroideryDetails}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, embroideryDetails: e.target.value }))
                      }
                      className={INPUT_CLASS}
                    />
                  </label>
                </div>

                <div>
                  <span className="eyebrow block text-[0.56rem] text-[#594630]">
                    Available Fabric Colour Shades ({form.fabricSwatches.length})
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {form.fabricSwatches.map((sw, idx) => (
                      <div
                        key={`${sw.name}-${idx}`}
                        className="inline-flex items-center gap-2 border border-[#D4D0C8] bg-[#FAF7F2] px-2.5 py-1 text-xs"
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/20"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span>{sw.name}</span>
                        {form.fabricSwatches.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                fabricSwatches: f.fabricSwatches.filter((_, i) => i !== idx),
                              }))
                            }
                            aria-label={`Remove shade ${sw.name}`}
                            className="text-[#8A2331] cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input
                      type="color"
                      value={newSwatchHex}
                      onChange={(e) => setNewSwatchHex(e.target.value)}
                      className="h-8 w-10 cursor-pointer border border-[#D4D0C8] bg-white p-0.5"
                    />
                    <input
                      type="text"
                      value={newSwatchName}
                      onChange={(e) => setNewSwatchName(e.target.value)}
                      placeholder="Shade name (e.g. Royal Champagne)"
                      className="flex-1 min-w-[160px] border border-[#D4D0C8] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#C2A477]"
                    />
                    <select
                      value={newSwatchFamily}
                      onChange={(e) =>
                        setNewSwatchFamily(e.target.value as FabricSwatchOption['family'])
                      }
                      className="border border-[#D4D0C8] bg-white px-2.5 py-1.5 text-xs outline-none"
                    >
                      {COLOUR_FAMILIES.map((fam) => (
                        <option key={fam} value={fam}>
                          {fam}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={addSwatch}
                      className="border border-[#14120F] px-3 py-1.5 text-xs text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
                    >
                      Add Shade
                    </button>
                  </div>
                </div>
              </div>

              {/* Images & Video Uploads */}
              <div className="border border-[#E8DCC8] bg-white p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="eyebrow text-[0.58rem] text-[#806747]">
                    Photography &amp; Product Video
                  </p>
                  <label className="eyebrow inline-flex cursor-pointer items-center gap-1.5 border border-[#14120F] px-3 py-1.5 text-[0.58rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC]">
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{uploading ? 'Uploading…' : 'Upload Images'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        void handleImageUpload(e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {form.images.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                    {form.images.map((url, idx) => (
                      <div key={`${url}-${idx}`} className="relative border border-[#E8DCC8]">
                        <img
                          src={url}
                          alt={`Preview ${idx + 1}`}
                          className="h-20 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              images: f.images.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Remove image"
                          className="absolute right-1 top-1 bg-[#14120F]/80 p-0.5 text-[#F8F4EC] cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid gap-3 md:grid-cols-2 border-t border-[#EFE7D8] pt-3">
                  <div>
                    <span className="eyebrow block text-[0.56rem] text-[#594630]">
                      Product Video (MP4 / WebM)
                    </span>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        type="text"
                        value={form.videoUrl}
                        onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))}
                        placeholder="/assets/uploads/..."
                        className="w-full border border-[#D4D0C8] px-2.5 py-1.5 text-xs outline-none"
                      />
                      <label className="shrink-0 cursor-pointer border border-[#C2A477] p-1.5 text-[#594630] hover:border-[#14120F]">
                        <Film className="h-4 w-4" />
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          className="sr-only"
                          onChange={(e) => {
                            void handleVideoUpload(e.target.files?.[0], 'videoUrl');
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <span className="eyebrow block text-[0.56rem] text-[#594630]">
                      Video Poster Image
                    </span>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        type="text"
                        value={form.videoPoster}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, videoPoster: e.target.value }))
                        }
                        placeholder="/assets/uploads/..."
                        className="w-full border border-[#D4D0C8] px-2.5 py-1.5 text-xs outline-none"
                      />
                      <label className="shrink-0 cursor-pointer border border-[#C2A477] p-1.5 text-[#594630] hover:border-[#14120F]">
                        <Upload className="h-4 w-4" />
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) => {
                            void handleVideoUpload(e.target.files?.[0], 'videoPoster');
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* SEO Metadata */}
              <div className="border border-[#E8DCC8] bg-white p-4 space-y-3">
                <p className="eyebrow text-[0.58rem] text-[#806747]">SEO &amp; Accessibility</p>
                <label className="block">
                  <span className="eyebrow text-[0.56rem] text-[#594630]">SEO Title</span>
                  <input
                    type="text"
                    value={form.seoTitle}
                    onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
                    placeholder="Nocturne Crystal Beaded Abaya — Maison Shamima"
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="block">
                  <span className="eyebrow text-[0.56rem] text-[#594630]">
                    SEO Meta Description
                  </span>
                  <textarea
                    rows={2}
                    value={form.seoDescription}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, seoDescription: e.target.value }))
                    }
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="block">
                  <span className="eyebrow text-[0.56rem] text-[#594630]">
                    Primary Image Alt Text
                  </span>
                  <input
                    type="text"
                    value={form.imageAlt}
                    onChange={(e) => setForm((f) => ({ ...f, imageAlt: e.target.value }))}
                    className={INPUT_CLASS}
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#E8DCC8] pt-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="eyebrow border border-[#D4D0C8] px-5 py-2.5 text-[0.6rem] text-[#594630] hover:border-[#14120F] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="eyebrow border border-[#14120F] bg-[#14120F] px-6 py-2.5 text-[0.6rem] text-[#F8F4EC] hover:bg-[#2B251F] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Publishing…' : form.id ? 'Save & Sync Live' : 'Create Abaya'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
