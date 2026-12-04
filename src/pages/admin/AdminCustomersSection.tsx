import React, { useCallback, useEffect, useState } from 'react';
import { Search, UserCheck, X } from 'lucide-react';
import {
  adminFetch,
  formatAdminDate,
  formatUsd,
  type AdminCustomerRecord,
} from './AdminTypes';

interface AdminCustomersSectionProps {
  token: string;
  showToast: (title: string, description?: string) => void;
}

interface CustomerDetailPayload {
  customer: Record<string, unknown>;
  orders: Array<{
    id: string;
    reference: string;
    status: string;
    payment_status: string;
    total_usd: number;
    formatted_total: string;
    created_at: string;
  }>;
  enquiries: Array<{
    id: string;
    reference: string;
    kind: string;
    status: string;
    subject: string;
    garment: string;
    message: string;
    created_at: string;
  }>;
}

export function AdminCustomersSection({ token, showToast }: AdminCustomersSectionProps) {
  const [customers, setCustomers] = useState<AdminCustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [selected, setSelected] = useState<AdminCustomerRecord | null>(null);
  const [detail, setDetail] = useState<CustomerDetailPayload | null>(null);
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
      const res = await adminFetch<{ ok: boolean; customers: AdminCustomerRecord[] }>(
        `/api/admin/customers${qs}`,
        token
      );
      setCustomers(res.customers || []);
    } catch (err) {
      showToast('Could not load clients', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [token, search, showToast]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const openClient = async (client: AdminCustomerRecord) => {
    setSelected(client);
    setNotes(client.notes || '');
    setTags(client.tags || '');
    setDetail(null);
    try {
      const res = await adminFetch<{ ok: boolean } & CustomerDetailPayload>(
        `/api/admin/customers/${encodeURIComponent(client.id)}`,
        token
      );
      setDetail({
        customer: res.customer,
        orders: res.orders || [],
        enquiries: res.enquiries || [],
      });
    } catch {
      // Non-fatal
    }
  };

  const handleSaveNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await adminFetch(`/api/admin/customers/${encodeURIComponent(selected.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ notes: notes.trim(), tags: tags.trim() }),
      });
      showToast(`Updated profile for ${selected.fullName}`);
      setSelected(null);
      await loadCustomers();
    } catch (err) {
      showToast('Update failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8DCC8] pb-5">
        <div>
          <p className="eyebrow text-[0.6rem] text-[#806747]">Private Clienteling</p>
          <h2 className="mt-1 font-display text-3xl text-[#14120F]">
            Customer Directory ({customers.length})
          </h2>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#806747]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client name, email, city..."
            className="w-full border border-[#D4D0C8] bg-white py-2 pl-9 pr-3 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
          />
        </div>
      </div>

      <div className="border border-[#E8DCC8] bg-white overflow-x-auto">
        {loading ? (
          <p className="py-12 text-center text-xs text-[#6E6254]">Loading client records…</p>
        ) : customers.length === 0 ? (
          <p className="py-12 text-center text-xs text-[#6E6254]">
            No client records found. Clients are added automatically when they place orders or submit enquiries.
          </p>
        ) : (
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E8DCC8] bg-[#FAF7F2] text-[0.58rem] uppercase tracking-[0.18em] text-[#806747]">
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">VIP Tags</th>
                <th className="px-4 py-3 font-medium text-right">Orders</th>
                <th className="px-4 py-3 font-medium text-right">Enquiries</th>
                <th className="px-4 py-3 font-medium text-right">Total Spend</th>
                <th className="px-4 py-3 text-right font-medium">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7D8]">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#14120F]">{c.fullName}</p>
                    <p className="text-[0.65rem] text-[#594630]">{c.email}</p>
                    {c.phone && <p className="text-[0.62rem] text-[#8E7F6B]">{c.phone}</p>}
                  </td>
                  <td className="px-4 py-3 text-[#594630]">
                    {[c.city, c.country].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td className="px-4 py-3">
                    {c.tags ? (
                      <span className="border border-[#C2A477] px-2 py-0.5 text-[0.58rem] uppercase tracking-[0.1em] text-[#594630]">
                        {c.tags}
                      </span>
                    ) : (
                      <span className="text-[#8E7F6B]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#14120F]">
                    {c.orderCount}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#594630]">
                    {c.enquiryCount}
                  </td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-[#14120F]">
                    {formatUsd(c.totalSpentUsd)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void openClient(c)}
                      className="border border-[#14120F] px-3 py-1.5 text-[0.58rem] uppercase tracking-[0.14em] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Customer Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#14120F]/65">
          <div className="h-full w-full max-w-xl overflow-y-auto border-l border-[#C2A477] bg-[#F8F4EC] p-6 md:p-8 text-[#14120F]">
            <div className="flex items-start justify-between border-b border-[#E8DCC8] pb-4">
              <div>
                <p className="eyebrow text-[0.58rem] text-[#806747]">Client Dossier</p>
                <h3 className="mt-1 font-display text-3xl text-[#14120F]">
                  {selected.fullName}
                </h3>
                <p className="mt-0.5 text-xs text-[#594630]">
                  {selected.email} {selected.phone ? `· ${selected.phone}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close client dossier"
                className="border border-[#D4D0C8] p-2 text-[#14120F] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 text-xs">
              <div className="border border-[#E8DCC8] bg-white p-3">
                <p className="eyebrow text-[0.54rem] text-[#806747]">Total Spend</p>
                <p className="mt-1 font-display text-xl tabular-nums text-[#14120F]">
                  {formatUsd(selected.totalSpentUsd)}
                </p>
              </div>
              <div className="border border-[#E8DCC8] bg-white p-3">
                <p className="eyebrow text-[0.54rem] text-[#806747]">Orders</p>
                <p className="mt-1 font-display text-xl tabular-nums text-[#14120F]">
                  {selected.orderCount}
                </p>
              </div>
              <div className="border border-[#E8DCC8] bg-white p-3">
                <p className="eyebrow text-[0.54rem] text-[#806747]">Enquiries</p>
                <p className="mt-1 font-display text-xl tabular-nums text-[#14120F]">
                  {selected.enquiryCount}
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => void handleSaveNotes(e)}
              className="mt-5 border border-[#E8DCC8] bg-white p-4 space-y-3 text-xs"
            >
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-[#806747]" />
                <p className="eyebrow text-[0.58rem] text-[#806747]">VIP Notes &amp; Sizing</p>
              </div>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Client Tier / Tags</span>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="VIP Couture, Bridal Private Client, Length 56"
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">
                  Clienteling &amp; Measurement Notes
                </span>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred abaya length, sleeve cut, embroidery preferences..."
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="eyebrow border border-[#14120F] bg-[#14120F] px-5 py-2 text-[0.58rem] text-[#F8F4EC] cursor-pointer"
                >
                  {saving ? 'Saving…' : 'Save Client Notes'}
                </button>
              </div>
            </form>

            {detail && (
              <>
                <div className="mt-5 border border-[#E8DCC8] bg-white p-4">
                  <p className="eyebrow text-[0.58rem] text-[#806747]">
                    Order History ({detail.orders.length})
                  </p>
                  {detail.orders.length === 0 ? (
                    <p className="mt-2 text-xs text-[#6E6254]">No direct orders yet.</p>
                  ) : (
                    <div className="mt-3 divide-y divide-[#EFE7D8] text-xs">
                      {detail.orders.map((o) => (
                        <div key={o.id} className="flex items-center justify-between py-2.5">
                          <div>
                            <p className="font-medium tabular-nums text-[#14120F]">
                              {o.reference}
                            </p>
                            <p className="text-[0.65rem] text-[#6E6254]">
                              {formatAdminDate(o.created_at)} · {o.status}
                            </p>
                          </div>
                          <span className="font-medium tabular-nums text-[#14120F]">
                            {o.formatted_total || formatUsd(o.total_usd)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-5 border border-[#E8DCC8] bg-white p-4">
                  <p className="eyebrow text-[0.58rem] text-[#806747]">
                    Bespoke &amp; Concierge Enquiries ({detail.enquiries.length})
                  </p>
                  {detail.enquiries.length === 0 ? (
                    <p className="mt-2 text-xs text-[#6E6254]">No enquiries submitted.</p>
                  ) : (
                    <div className="mt-3 divide-y divide-[#EFE7D8] text-xs">
                      {detail.enquiries.map((eq) => (
                        <div key={eq.id} className="py-2.5">
                          <div className="flex justify-between">
                            <span className="font-medium text-[#14120F]">
                              {eq.reference} ({eq.kind})
                            </span>
                            <span className="text-[0.65rem] uppercase text-[#806747]">
                              {eq.status}
                            </span>
                          </div>
                          {eq.garment && (
                            <p className="mt-0.5 text-[0.68rem] text-[#594630]">{eq.garment}</p>
                          )}
                          {eq.message && (
                            <p className="mt-1 text-[0.68rem] text-[#6E6254]">{eq.message}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
