import React, { useCallback, useEffect, useState } from 'react';
import { Minus, Plus, RefreshCw } from 'lucide-react';
import {
  adminFetch,
  formatAdminDateTime,
  type AdminInventoryItem,
  type AdminInventoryMovement,
} from './AdminTypes';

interface AdminInventorySectionProps {
  token: string;
  onCatalogMutated: () => Promise<void>;
  showToast: (title: string, description?: string) => void;
}

export function AdminInventorySection({
  token,
  onCatalogMutated,
  showToast,
}: AdminInventorySectionProps) {
  const [items, setItems] = useState<AdminInventoryItem[]>([]);
  const [movements, setMovements] = useState<AdminInventoryMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [adjusting, setAdjusting] = useState<AdminInventoryItem | null>(null);
  const [newQty, setNewQty] = useState('');
  const [newThreshold, setNewThreshold] = useState('');
  const [reason, setReason] = useState('Atelier stock recount');
  const [saving, setSaving] = useState(false);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch<{
        ok: boolean;
        items: AdminInventoryItem[];
        movements: AdminInventoryMovement[];
      }>('/api/admin/inventory', token);
      setItems(res.items || []);
      setMovements(res.movements || []);
    } catch (err) {
      showToast('Could not load inventory', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [token, showToast]);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const quickAdjust = async (productId: string, delta: number) => {
    try {
      await adminFetch('/api/admin/inventory/adjust', token, {
        method: 'POST',
        body: JSON.stringify({
          productId,
          delta,
          reason: delta > 0 ? 'Quick atelier restock (+1)' : 'Quick atelier allocation (-1)',
        }),
      });
      await Promise.all([loadInventory(), onCatalogMutated()]);
    } catch (err) {
      showToast('Adjustment failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjusting) return;
    setSaving(true);
    try {
      await adminFetch('/api/admin/inventory/adjust', token, {
        method: 'POST',
        body: JSON.stringify({
          productId: adjusting.product_id,
          setQty: Math.max(0, Math.round(Number(newQty) || 0)),
          lowStockThreshold: Math.max(0, Math.round(Number(newThreshold) || 3)),
          reason: reason.trim() || 'Manual atelier recount',
        }),
      });
      showToast(`Stock updated for ${adjusting.name}`);
      setAdjusting(null);
      await Promise.all([loadInventory(), onCatalogMutated()]);
    } catch (err) {
      showToast('Update failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const lowStockCount = items.filter(
    (it) => it.status !== 'archived' && it.stock_qty <= it.low_stock_threshold
  ).length;
  const totalUnits = items.reduce((s, it) => s + it.stock_qty, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8DCC8] pb-5">
        <div>
          <p className="eyebrow text-[0.6rem] text-[#806747]">Atelier Stock Ledger</p>
          <h2 className="mt-1 font-display text-3xl text-[#14120F]">
            Inventory &amp; Replenishment
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void loadInventory()}
          disabled={loading}
          className="eyebrow inline-flex items-center gap-1.5 border border-[#D4D0C8] bg-white px-4 py-2 text-[0.58rem] text-[#594630] hover:border-[#14120F] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Sync Ledger
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="border border-[#E8DCC8] bg-white p-4">
          <p className="eyebrow text-[0.56rem] text-[#806747]">Total Units in Atelier</p>
          <p className="mt-2 font-display text-2xl tabular-nums text-[#14120F]">{totalUnits}</p>
        </div>
        <div className="border border-[#E8DCC8] bg-white p-4">
          <p className="eyebrow text-[0.56rem] text-[#806747]">Tracked Abayas</p>
          <p className="mt-2 font-display text-2xl tabular-nums text-[#14120F]">{items.length}</p>
        </div>
        <div className="border border-[#E8DCC8] bg-white p-4">
          <p className="eyebrow text-[0.56rem] text-[#806747]">Low or Out of Stock</p>
          <p
            className={`mt-2 font-display text-2xl tabular-nums ${
              lowStockCount > 0 ? 'text-[#8A2331]' : 'text-[#14120F]'
            }`}
          >
            {lowStockCount}
          </p>
        </div>
      </div>

      {/* Stock Table */}
      <div className="border border-[#E8DCC8] bg-white overflow-x-auto">
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#E8DCC8] bg-[#FAF7F2] text-[0.58rem] uppercase tracking-[0.18em] text-[#806747]">
              <th className="px-4 py-3 font-medium">SKU</th>
              <th className="px-4 py-3 font-medium">Abaya Creation</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Available Qty</th>
              <th className="px-4 py-3 font-medium text-right">Threshold</th>
              <th className="px-4 py-3 font-medium text-right">Quick Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE7D8]">
            {items.map((item) => {
              const isLow = item.stock_qty <= item.low_stock_threshold;
              return (
                <tr key={item.product_id} className="hover:bg-[#FAF7F2]/60">
                  <td className="px-4 py-3 tabular-nums text-[#594630]">{item.sku}</td>
                  <td className="px-4 py-3 font-medium text-[#14120F]">{item.name}</td>
                  <td className="px-4 py-3 capitalize text-[#594630]">
                    {item.category.replace(/-/g, ' ')}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`border px-2 py-0.5 text-[0.58rem] uppercase tracking-[0.12em] ${
                        item.stock_qty === 0 || item.status === 'out_of_stock'
                          ? 'border-[#9E3B46] text-[#8A2331]'
                          : isLow
                            ? 'border-[#C2A477] text-[#806747]'
                            : 'border-[#D4D0C8] text-[#14120F]'
                      }`}
                    >
                      {item.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums">
                    <span className={isLow ? 'text-[#8A2331]' : 'text-[#14120F]'}>
                      {item.stock_qty}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#6E6254]">
                    {item.low_stock_threshold}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void quickAdjust(item.product_id, -1)}
                        disabled={item.stock_qty === 0}
                        aria-label={`Decrease stock for ${item.name}`}
                        className="border border-[#D4D0C8] p-1.5 text-[#14120F] disabled:opacity-40 hover:border-[#14120F] cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void quickAdjust(item.product_id, 1)}
                        aria-label={`Increase stock for ${item.name}`}
                        className="border border-[#D4D0C8] p-1.5 text-[#14120F] hover:border-[#14120F] cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAdjusting(item);
                          setNewQty(String(item.stock_qty));
                          setNewThreshold(String(item.low_stock_threshold));
                          setReason('Atelier stock audit');
                        }}
                        className="ml-1 border border-[#14120F] px-2.5 py-1 text-[0.58rem] uppercase tracking-[0.12em] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
                      >
                        Set
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Audit Movement Log */}
      <div className="border border-[#E8DCC8] bg-white p-6">
        <p className="eyebrow text-[0.58rem] text-[#806747]">Stock Audit Trail</p>
        <h3 className="mt-1 font-display text-2xl text-[#14120F]">Recent Movements</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E8DCC8] text-[0.56rem] uppercase tracking-[0.16em] text-[#806747]">
                <th className="py-2.5 pr-4 font-medium">Timestamp</th>
                <th className="py-2.5 pr-4 font-medium">Abaya</th>
                <th className="py-2.5 pr-4 font-medium">Change</th>
                <th className="py-2.5 pr-4 font-medium">Balance</th>
                <th className="py-2.5 pr-4 font-medium">Reason</th>
                <th className="py-2.5 font-medium">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7D8]">
              {movements.map((mov) => (
                <tr key={mov.id}>
                  <td className="py-2.5 pr-4 tabular-nums text-[#6E6254]">
                    {formatAdminDateTime(mov.created_at)}
                  </td>
                  <td className="py-2.5 pr-4 text-[#14120F]">
                    {mov.product_name} <span className="text-[#8E7F6B]">({mov.sku})</span>
                  </td>
                  <td
                    className={`py-2.5 pr-4 tabular-nums font-medium ${
                      mov.delta_qty > 0
                        ? 'text-[#3F5D3A]'
                        : mov.delta_qty < 0
                          ? 'text-[#8A2331]'
                          : 'text-[#594630]'
                    }`}
                  >
                    {mov.delta_qty > 0 ? `+${mov.delta_qty}` : mov.delta_qty}
                  </td>
                  <td className="py-2.5 pr-4 tabular-nums text-[#14120F]">{mov.balance_after}</td>
                  <td className="py-2.5 pr-4 text-[#594630]">{mov.reason}</td>
                  <td className="py-2.5 text-[#6E6254]">{mov.actor_email || 'system'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Adjustment Modal */}
      {adjusting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14120F]/65 p-4">
          <form
            onSubmit={(e) => void handleSaveModal(e)}
            className="w-full max-w-md border border-[#C2A477] bg-[#F8F4EC] p-6 text-xs text-[#14120F]"
          >
            <p className="eyebrow text-[0.58rem] text-[#806747]">Update Inventory Count</p>
            <h3 className="mt-1 font-display text-2xl text-[#14120F]">{adjusting.name}</h3>

            <div className="mt-5 space-y-4">
              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Exact Stock Quantity
                </span>
                <input
                  type="number"
                  min={0}
                  required
                  value={newQty}
                  onChange={(e) => setNewQty(e.target.value)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Low-Stock Alert Threshold
                </span>
                <input
                  type="number"
                  min={0}
                  required
                  value={newThreshold}
                  onChange={(e) => setNewThreshold(e.target.value)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Audit Reason</span>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjusting(null)}
                className="eyebrow border border-[#D4D0C8] px-4 py-2 text-[0.58rem] text-[#594630] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="eyebrow border border-[#14120F] bg-[#14120F] px-5 py-2 text-[0.58rem] text-[#F8F4EC] cursor-pointer"
              >
                {saving ? 'Saving…' : 'Save Stock'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
