import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Tag, Trash2, X } from 'lucide-react';
import {
  adminFetch,
  formatAdminDate,
  formatUsd,
  type AdminDiscountRecord,
} from './AdminTypes';

interface AdminDiscountsSectionProps {
  token: string;
  showToast: (title: string, description?: string) => void;
}

export function AdminDiscountsSection({ token, showToast }: AdminDiscountsSectionProps) {
  const [discounts, setDiscounts] = useState<AdminDiscountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [value, setValue] = useState('15');
  const [minOrderUsd, setMinOrderUsd] = useState('0');
  const [usageLimit, setUsageLimit] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [saving, setSaving] = useState(false);

  const loadDiscounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{ ok: boolean; discounts: AdminDiscountRecord[] }>(
        '/api/admin/discounts',
        token
      );
      setDiscounts(res.discounts || []);
    } catch (err) {
      showToast('Could not load offers', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [token, showToast]);

  useEffect(() => {
    void loadDiscounts();
  }, [loadDiscounts]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminFetch('/api/admin/discounts', token, {
        method: 'POST',
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          title: title.trim() || code.trim().toUpperCase(),
          discountType,
          value: Number(value),
          minOrderUsd: Number(minOrderUsd || 0),
          usageLimit: usageLimit.trim() ? Number(usageLimit) : null,
          startsAt: startsAt.trim() || null,
          expiresAt: expiresAt.trim() || null,
          isActive: true,
        }),
      });
      showToast(`Privilege code ${code.toUpperCase()} created`);
      setModalOpen(false);
      setCode('');
      setTitle('');
      setValue('15');
      setMinOrderUsd('0');
      setUsageLimit('');
      setStartsAt('');
      setExpiresAt('');
      await loadDiscounts();
    } catch (err) {
      showToast('Could not create code', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item: AdminDiscountRecord) => {
    try {
      await adminFetch(`/api/admin/discounts/${encodeURIComponent(item.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      showToast(`${item.code} ${item.isActive ? 'paused' : 'activated'}`);
      await loadDiscounts();
    } catch (err) {
      showToast('Action failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDelete = async (item: AdminDiscountRecord) => {
    try {
      await adminFetch(`/api/admin/discounts/${encodeURIComponent(item.id)}`, token, {
        method: 'DELETE',
      });
      showToast(`Deleted ${item.code}`);
      await loadDiscounts();
    } catch (err) {
      showToast('Could not delete', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8DCC8] pb-5">
        <div>
          <p className="eyebrow text-[0.6rem] text-[#806747]">Private Client Privileges</p>
          <h2 className="mt-1 font-display text-3xl text-[#14120F]">
            Offers &amp; Discount Codes ({discounts.length})
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="eyebrow inline-flex items-center gap-2 border border-[#14120F] bg-[#14120F] px-5 py-2.5 text-[0.6rem] text-[#F8F4EC] hover:bg-[#2B251F] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 text-[#C2A477]" />
          Create Privilege Code
        </button>
      </div>

      <div className="border border-[#E8DCC8] bg-white overflow-x-auto">
        {loading ? (
          <p className="py-12 text-center text-xs text-[#6E6254]">Loading offers…</p>
        ) : discounts.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#6E6254]">
            <Tag className="mx-auto mb-2 h-5 w-5 text-[#C2A477]" />
            <p>No active privilege codes created yet. Create one to enable checkout redemptions.</p>
          </div>
        ) : (
          <table className="w-full min-w-[740px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E8DCC8] bg-[#FAF7F2] text-[0.58rem] uppercase tracking-[0.18em] text-[#806747]">
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Campaign Title</th>
                <th className="px-4 py-3 font-medium">Benefit</th>
                <th className="px-4 py-3 font-medium">Minimum Order</th>
                <th className="px-4 py-3 font-medium">Redemptions</th>
                <th className="px-4 py-3 font-medium">Validity</th>
                <th className="px-4 py-3 font-medium">State</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7D8]">
              {discounts.map((d) => (
                <tr key={d.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="px-4 py-3 font-medium tracking-wider text-[#14120F]">{d.code}</td>
                  <td className="px-4 py-3 text-[#594630]">{d.title}</td>
                  <td className="px-4 py-3 font-medium tabular-nums text-[#14120F]">
                    {d.discountType === 'percentage' ? `${d.value}% off` : `${formatUsd(d.value)} off`}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#594630]">
                    {d.minOrderUsd > 0 ? formatUsd(d.minOrderUsd) : 'No minimum'}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#594630]">
                    {d.usedCount} / {d.usageLimit ?? 'Unlimited'}
                  </td>
                  <td className="px-4 py-3 text-[0.68rem] text-[#6E6254]">
                    {d.startsAt ? formatAdminDate(d.startsAt) : 'Immediate'} →{' '}
                    {d.expiresAt ? formatAdminDate(d.expiresAt) : 'Ongoing'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void handleToggle(d)}
                      className={`border px-2.5 py-0.5 text-[0.58rem] uppercase tracking-[0.12em] cursor-pointer ${
                        d.isActive
                          ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                          : 'border-[#D4D0C8] text-[#6E6254]'
                      }`}
                    >
                      {d.isActive ? 'Active' : 'Paused'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void handleDelete(d)}
                      aria-label={`Delete ${d.code}`}
                      className="border border-[#D4D0C8] p-1.5 text-[#8A2331] hover:border-[#8A2331] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14120F]/65 p-4">
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="w-full max-w-lg border border-[#C2A477] bg-[#F8F4EC] p-6 text-xs text-[#14120F]"
          >
            <div className="flex items-center justify-between border-b border-[#E8DCC8] pb-3">
              <h3 className="font-display text-2xl text-[#14120F]">New Privilege Code</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="border border-[#D4D0C8] p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Code *</span>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="ATELIER15"
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs uppercase outline-none focus:border-[#C2A477]"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Campaign Title</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Private Client Preview"
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Discount Type</span>
                <select
                  value={discountType}
                  onChange={(e) =>
                    setDiscountType(e.target.value as 'percentage' | 'fixed')
                  }
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed USD ($)</option>
                </select>
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  {discountType === 'percentage' ? 'Percentage (1–90%)' : 'Amount (USD)'} *
                </span>
                <input
                  type="number"
                  required
                  min={1}
                  max={discountType === 'percentage' ? 90 : 5000}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Min Order Subtotal (USD)
                </span>
                <input
                  type="number"
                  min={0}
                  value={minOrderUsd}
                  onChange={(e) => setMinOrderUsd(e.target.value)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Usage Limit (Optional)
                </span>
                <input
                  type="number"
                  min={1}
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(e.target.value)}
                  placeholder="Unlimited"
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Starts On</span>
                <input
                  type="date"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Expires On</span>
                <input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-[#E8DCC8] pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="eyebrow border border-[#D4D0C8] px-4 py-2 text-[0.58rem] text-[#594630] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="eyebrow border border-[#14120F] bg-[#14120F] px-5 py-2 text-[0.58rem] text-[#F8F4EC] cursor-pointer"
              >
                {saving ? 'Creating…' : 'Publish Discount'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
