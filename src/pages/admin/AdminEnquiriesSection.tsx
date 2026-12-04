import React, { useCallback, useEffect, useState } from 'react';
import {
  ExternalLink,
  Mail,
  MessageCircle,
  Search,
  Settings,
  X,
} from 'lucide-react';
import {
  adminFetch,
  formatAdminDateTime,
  type AdminEnquiryRecord,
  type AdminRole,
  type WhatsAppBusinessConfig,
} from './AdminTypes';

interface AdminEnquiriesSectionProps {
  token: string;
  role: AdminRole;
  showToast: (title: string, description?: string) => void;
}

const ENQUIRY_KINDS = ['all', 'bespoke', 'contact', 'wholesale', 'chat', 'order'] as const;
const ENQUIRY_STATUSES = ['received', 'in_review', 'responded', 'closed'] as const;

export function AdminEnquiriesSection({
  token,
  role,
  showToast,
}: AdminEnquiriesSectionProps) {
  const [enquiries, setEnquiries] = useState<AdminEnquiryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const [selected, setSelected] = useState<AdminEnquiryRecord | null>(null);
  const [editStatus, setEditStatus] = useState<AdminEnquiryRecord['status']>('received');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Super Admin WhatsApp Business API state
  const [waConfig, setWaConfig] = useState<WhatsAppBusinessConfig>({
    enabled: false,
    approved: false,
    phoneNumberId: '',
    businessAccountId: '',
    hasToken: false,
  });
  const [waTokenInput, setWaTokenInput] = useState('');
  const [savingWa, setSavingWa] = useState(false);

  const isSuperAdmin = role === 'super_admin';

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (kindFilter !== 'all') qs.set('kind', kindFilter);
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (search.trim()) qs.set('q', search.trim());

      const res = await adminFetch<{ ok: boolean; enquiries: AdminEnquiryRecord[] }>(
        `/api/admin/enquiries?${qs.toString()}`,
        token
      );
      setEnquiries(res.enquiries || []);
    } catch (err) {
      showToast('Could not load enquiries', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [token, kindFilter, statusFilter, search, showToast]);

  const loadWaSettings = useCallback(async () => {
    if (!isSuperAdmin) return;
    try {
      const res = await adminFetch<{
        ok: boolean;
        whatsappBusinessApi?: WhatsAppBusinessConfig;
      }>('/api/admin/content', token);
      if (res.whatsappBusinessApi) {
        setWaConfig(res.whatsappBusinessApi);
      }
    } catch {
      // Non-fatal
    }
  }, [token, isSuperAdmin]);

  useEffect(() => {
    void loadEnquiries();
    void loadWaSettings();
  }, [loadEnquiries, loadWaSettings]);

  const openEnquiry = (eq: AdminEnquiryRecord) => {
    setSelected(eq);
    setEditStatus(eq.status);
    setEditNotes(eq.internalNotes || '');
  };

  const handleUpdateEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await adminFetch(`/api/admin/enquiries/${encodeURIComponent(selected.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ status: editStatus, internalNotes: editNotes.trim() }),
      });
      showToast(`Enquiry ${selected.reference} updated`);
      setSelected(null);
      await loadEnquiries();
    } catch (err) {
      showToast('Update failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWhatsAppConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    setSavingWa(true);
    try {
      const res = await adminFetch<{ ok: boolean; whatsappBusinessApi: WhatsAppBusinessConfig }>(
        '/api/admin/whatsapp-business',
        token,
        {
          method: 'PUT',
          body: JSON.stringify({
            enabled: waConfig.enabled,
            approved: waConfig.approved,
            phoneNumberId: waConfig.phoneNumberId.trim(),
            businessAccountId: waConfig.businessAccountId.trim(),
            accessToken: waTokenInput.trim() || undefined,
          }),
        }
      );
      setWaConfig(res.whatsappBusinessApi);
      setWaTokenInput('');
      showToast('WhatsApp Business API settings saved');
    } catch (err) {
      showToast('Save failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingWa(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E8DCC8] pb-5">
        <p className="eyebrow text-[0.6rem] text-[#806747]">Clienteling &amp; Private Requests</p>
        <h2 className="mt-1 font-display text-3xl text-[#14120F]">
          Enquiries &amp; Communication ({enquiries.length})
        </h2>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#E8DCC8] bg-white p-4">
        <div className="flex flex-wrap gap-1.5">
          {ENQUIRY_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`eyebrow border px-3 py-1.5 text-[0.56rem] cursor-pointer ${
                kindFilter === k
                  ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                  : 'border-[#D4D0C8] text-[#594630]'
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by enquiry status"
            className="border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none"
          >
            <option value="all">All Statuses</option>
            {ENQUIRY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.replace(/_/g, ' ').toUpperCase()}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#806747]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client or ref..."
              className="border border-[#D4D0C8] bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#C2A477]"
            />
          </div>
        </div>
      </div>

      {/* Enquiries Table */}
      <div className="border border-[#E8DCC8] bg-white overflow-x-auto">
        {loading ? (
          <p className="py-12 text-center text-xs text-[#6E6254]">Loading client enquiries…</p>
        ) : enquiries.length === 0 ? (
          <p className="py-12 text-center text-xs text-[#6E6254]">
            No client enquiries recorded in this filter yet.
          </p>
        ) : (
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E8DCC8] bg-[#FAF7F2] text-[0.58rem] uppercase tracking-[0.18em] text-[#806747]">
                <th className="px-4 py-3 font-medium">Reference</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Garment / Subject</th>
                <th className="px-4 py-3 font-medium">Received</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Respond</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7D8]">
              {enquiries.map((eq) => (
                <tr key={eq.id} className="hover:bg-[#FAF7F2]/60">
                  <td className="px-4 py-3 font-medium tabular-nums text-[#14120F]">
                    {eq.reference}
                  </td>
                  <td className="px-4 py-3 uppercase text-[0.62rem] tracking-[0.12em] text-[#806747]">
                    {eq.kind}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#14120F]">{eq.clientName || 'Guest'}</p>
                    <p className="text-[0.65rem] text-[#594630]">{eq.clientEmail}</p>
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <p className="truncate font-medium text-[#14120F]">
                      {eq.garment || eq.subject || 'General Concierge'}
                    </p>
                    {eq.message && (
                      <p className="truncate text-[0.65rem] text-[#6E6254]">{eq.message}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#594630]">
                    {formatAdminDateTime(eq.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="border border-[#C2A477] px-2 py-0.5 text-[0.58rem] uppercase tracking-[0.1em] text-[#594630]">
                      {eq.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEnquiry(eq)}
                      className="border border-[#14120F] px-3 py-1.5 text-[0.58rem] uppercase tracking-[0.14em] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
                    >
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Super Admin: WhatsApp Business Cloud API Integration */}
      {isSuperAdmin && (
        <form
          onSubmit={(e) => void handleSaveWhatsAppConfig(e)}
          className="border border-[#E8DCC8] bg-white p-6 space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE7D8] pb-3">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-[#806747]" />
              <div>
                <h3 className="font-display text-2xl text-[#14120F]">
                  WhatsApp Business Cloud API (Super Admin)
                </h3>
                <p className="text-[0.7rem] text-[#594630]">
                  Configure verified Meta WhatsApp Business credentials when approved. Direct deep-links remain active regardless.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={waConfig.approved}
                  onChange={(e) =>
                    setWaConfig((w) => ({ ...w, approved: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#14120F]"
                />
                <span>Meta Approved</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={waConfig.enabled}
                  onChange={(e) =>
                    setWaConfig((w) => ({ ...w, enabled: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#14120F]"
                />
                <span>Enable Cloud Integration</span>
              </label>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="block">
              <span className="eyebrow text-[0.56rem] text-[#594630]">Phone Number ID</span>
              <input
                type="text"
                value={waConfig.phoneNumberId}
                onChange={(e) =>
                  setWaConfig((w) => ({ ...w, phoneNumberId: e.target.value }))
                }
                placeholder="e.g. 104982716455201"
                className="mt-1 w-full border border-[#D4D0C8] px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
              />
            </label>

            <label className="block">
              <span className="eyebrow text-[0.56rem] text-[#594630]">
                Business Account ID
              </span>
              <input
                type="text"
                value={waConfig.businessAccountId}
                onChange={(e) =>
                  setWaConfig((w) => ({ ...w, businessAccountId: e.target.value }))
                }
                placeholder="e.g. 288940129384712"
                className="mt-1 w-full border border-[#D4D0C8] px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
              />
            </label>

            <label className="block">
              <span className="eyebrow text-[0.56rem] text-[#594630]">
                Access Token {waConfig.hasToken ? '(Configured · Leave blank to keep)' : ''}
              </span>
              <input
                type="password"
                value={waTokenInput}
                onChange={(e) => setWaTokenInput(e.target.value)}
                placeholder={waConfig.hasToken ? '••••••••••••' : 'Paste Meta permanent token'}
                className="mt-1 w-full border border-[#D4D0C8] px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingWa}
              className="eyebrow border border-[#14120F] bg-[#14120F] px-5 py-2 text-[0.58rem] text-[#F8F4EC] cursor-pointer"
            >
              {savingWa ? 'Saving…' : 'Save WhatsApp API Settings'}
            </button>
          </div>
        </form>
      )}

      {/* Enquiry Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#14120F]/65">
          <div className="h-full w-full max-w-xl overflow-y-auto border-l border-[#C2A477] bg-[#F8F4EC] p-6 md:p-8 text-[#14120F]">
            <div className="flex items-start justify-between border-b border-[#E8DCC8] pb-4">
              <div>
                <p className="eyebrow text-[0.58rem] text-[#806747]">
                  {selected.kind.toUpperCase()} ENQUIRY
                </p>
                <h3 className="mt-1 font-display text-3xl text-[#14120F]">
                  {selected.reference}
                </h3>
                <p className="mt-0.5 text-xs text-[#594630]">
                  {formatAdminDateTime(selected.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close enquiry"
                className="border border-[#D4D0C8] p-2 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 border border-[#E8DCC8] bg-white p-4 text-xs space-y-2">
              <p className="font-medium text-[#14120F]">{selected.clientName}</p>
              <p className="text-[#594630]">{selected.clientEmail}</p>
              {selected.clientPhone && <p className="text-[#594630]">{selected.clientPhone}</p>}
              {selected.country && <p className="text-[#594630]">{selected.country}</p>}

              <div className="flex flex-wrap gap-2 pt-2">
                {selected.clientEmail && (
                  <a
                    href={`mailto:${selected.clientEmail}?subject=${encodeURIComponent(
                      `Re: Maison Shamima Enquiry (${selected.reference})`
                    )}`}
                    className="inline-flex items-center gap-1.5 border border-[#D4D0C8] px-3 py-1.5 text-[0.6rem] hover:border-[#14120F]"
                  >
                    <Mail className="h-3 w-3" />
                    Reply via Email
                  </a>
                )}
                {selected.clientPhone &&
                  selected.clientPhone.replace(/[^\d]/g, '').length >= 7 && (
                    <a
                      href={`https://wa.me/${selected.clientPhone.replace(
                        /[^\d]/g,
                        ''
                      )}?text=${encodeURIComponent(
                        `Dear ${selected.clientName}, warm greetings from Maison Shamima regarding your enquiry ${selected.reference}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 border border-[#C2A477] px-3 py-1.5 text-[0.6rem] text-[#594630] hover:border-[#14120F]"
                    >
                      <MessageCircle className="h-3 w-3" />
                      Message on WhatsApp
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
              </div>
            </div>

            <div className="mt-5 border border-[#E8DCC8] bg-white p-4 text-xs space-y-3">
              {selected.garment && (
                <div>
                  <span className="eyebrow text-[0.54rem] text-[#806747]">
                    Abaya Creation / Subject
                  </span>
                  <p className="mt-1 font-medium text-[#14120F]">{selected.garment}</p>
                </div>
              )}
              {selected.message && (
                <div>
                  <span className="eyebrow text-[0.54rem] text-[#806747]">Client Message</span>
                  <p className="mt-1 leading-relaxed text-[#594630] whitespace-pre-wrap">
                    {selected.message}
                  </p>
                </div>
              )}
              {Object.keys(selected.details || {}).length > 0 && (
                <div className="border-t border-[#EFE7D8] pt-3">
                  <span className="eyebrow text-[0.54rem] text-[#806747]">
                    Measurements &amp; Preferences
                  </span>
                  <dl className="mt-2 grid grid-cols-2 gap-2">
                    {Object.entries(selected.details).map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-[0.62rem] uppercase text-[#806747]">{k}</dt>
                        <dd className="text-[#14120F]">{String(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => void handleUpdateEnquiry(e)}
              className="mt-5 border border-[#E8DCC8] bg-white p-4 text-xs space-y-4"
            >
              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Enquiry Status</span>
                <select
                  value={editStatus}
                  onChange={(e) =>
                    setEditStatus(e.target.value as AdminEnquiryRecord['status'])
                  }
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                >
                  {ENQUIRY_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st.replace(/_/g, ' ').toUpperCase()}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="eyebrow text-[0.56rem] text-[#594630]">Internal Notes</span>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none focus:border-[#C2A477]"
                />
              </label>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="eyebrow border border-[#D4D0C8] px-4 py-2 text-[0.58rem] text-[#594630] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="eyebrow border border-[#14120F] bg-[#14120F] px-5 py-2 text-[0.58rem] text-[#F8F4EC] cursor-pointer"
                >
                  {saving ? 'Saving…' : 'Update Enquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
