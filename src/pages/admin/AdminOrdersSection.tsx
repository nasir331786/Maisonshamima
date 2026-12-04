import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  Mail,
  MessageCircle,
  Printer,
  Search,
  Truck,
  X,
} from 'lucide-react';
import {
  adminFetch,
  downloadAuthenticatedCsv,
  formatAdminDate,
  formatAdminDateTime,
  formatUsd,
  type AdminOrderRecord,
  type OrderStatusValue,
  type PaymentStatusValue,
} from './AdminTypes';

interface AdminOrdersSectionProps {
  token: string;
  onCatalogMutated: () => Promise<void>;
  showToast: (title: string, description?: string) => void;
}

const ORDER_STATUSES: OrderStatusValue[] = [
  'pending',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
  'rejected',
];

const PAYMENT_STATUSES: PaymentStatusValue[] = [
  'pending',
  'awaiting_invoice',
  'paid',
  'refunded',
  'failed',
];

function buildWhatsAppOrderUpdateUrl(order: AdminOrderRecord, nextStatus: string): string | null {
  const digits = (order.customer.phone || '').replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  const trackingLine =
    order.trackingNumber && order.courierName
      ? ` Courier: ${order.courierName} · Tracking: ${order.trackingNumber}.`
      : order.trackingNumber
        ? ` Tracking: ${order.trackingNumber}.`
        : '';
  const msg = `Dear ${order.customer.fullName || 'Client'}, warm greetings from Maison Shamima. Your couture abaya order ${order.reference} is now ${nextStatus.toUpperCase()}.${trackingLine}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export function AdminOrdersSection({
  token,
  onCatalogMutated,
  showToast,
}: AdminOrdersSectionProps) {
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [selectedOrder, setSelectedOrder] = useState<AdminOrderRecord | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<AdminOrderRecord | null>(null);
  const [saving, setSaving] = useState(false);

  // Editable order fields in detail drawer
  const [editStatus, setEditStatus] = useState<OrderStatusValue>('pending');
  const [editPaymentStatus, setEditPaymentStatus] =
    useState<PaymentStatusValue>('awaiting_invoice');
  const [editCourier, setEditCourier] = useState('');
  const [editTracking, setEditTracking] = useState('');
  const [editDispatch, setEditDispatch] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('q', search.trim());
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      if (paymentFilter !== 'all') qs.set('paymentStatus', paymentFilter);
      if (dateFrom) qs.set('from', dateFrom);
      if (dateTo) qs.set('to', dateTo);

      const res = await adminFetch<{ ok: boolean; orders: AdminOrderRecord[] }>(
        `/api/admin/orders?${qs.toString()}`,
        token
      );
      setOrders(res.orders || []);
    } catch (err) {
      showToast('Could not load orders', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [token, search, statusFilter, paymentFilter, dateFrom, dateTo, showToast]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const openOrder = (order: AdminOrderRecord) => {
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditPaymentStatus(order.paymentStatus);
    setEditCourier(order.courierName || '');
    setEditTracking(order.trackingNumber || '');
    setEditDispatch(order.estimatedDispatch || '');
    setEditNotes(order.internalNotes || '');
  };

  const handleSaveOrderUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    try {
      await adminFetch(`/api/admin/orders/${encodeURIComponent(selectedOrder.id)}`, token, {
        method: 'PATCH',
        body: JSON.stringify({
          status: editStatus,
          paymentStatus: editPaymentStatus,
          courierName: editCourier.trim(),
          trackingNumber: editTracking.trim(),
          estimatedDispatch: editDispatch.trim(),
          internalNotes: editNotes.trim(),
        }),
      });
      showToast(`Order ${selectedOrder.reference} updated`);
      setSelectedOrder(null);
      await Promise.all([loadOrders(), onCatalogMutated()]);
    } catch (err) {
      showToast('Update failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      await downloadAuthenticatedCsv(
        '/api/admin/orders/export.csv',
        'maison-shamima-orders.csv',
        token
      );
      showToast('Orders CSV exported');
    } catch (err) {
      showToast('Export failed', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8DCC8] pb-5">
        <div>
          <p className="eyebrow text-[0.6rem] text-[#806747]">Direct Website Orders &amp; Fulfillment</p>
          <h2 className="mt-1 font-display text-3xl text-[#14120F]">
            Order Management ({orders.length})
          </h2>
        </div>

        <button
          type="button"
          onClick={() => void handleExportCsv()}
          className="eyebrow inline-flex items-center gap-2 border border-[#14120F] bg-white px-4 py-2.5 text-[0.6rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Export Orders CSV
        </button>
      </div>

      {/* Filter Bar */}
      <div className="grid gap-3 border border-[#E8DCC8] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#806747]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, client name, email, city, tracking..."
            className="w-full border border-[#D4D0C8] bg-white py-2 pl-9 pr-3 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by order status"
          className="border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
        >
          <option value="all">All Delivery Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.toUpperCase()}
            </option>
          ))}
        </select>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          aria-label="Filter by payment status"
          className="border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
        >
          <option value="all">All Payment Statuses</option>
          {PAYMENT_STATUSES.map((p) => (
            <option key={p} value={p}>
              {p.replace(/_/g, ' ').toUpperCase()}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="From date"
            className="w-1/2 border border-[#D4D0C8] bg-white px-2 py-2 text-[0.7rem] text-[#14120F] outline-none"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="To date"
            className="w-1/2 border border-[#D4D0C8] bg-white px-2 py-2 text-[0.7rem] text-[#14120F] outline-none"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="border border-[#E8DCC8] bg-white overflow-x-auto">
        {loading ? (
          <p className="py-12 text-center text-xs text-[#6E6254]">Loading atelier orders…</p>
        ) : orders.length === 0 ? (
          <p className="py-12 text-center text-xs text-[#6E6254]">
            No orders match your current filters. Real client orders from Checkout will appear here.
          </p>
        ) : (
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E8DCC8] bg-[#FAF7F2] text-[0.58rem] uppercase tracking-[0.18em] text-[#806747]">
                <th className="px-4 py-3 font-medium">Order Ref</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Creations &amp; Qty</th>
                <th className="px-4 py-3 font-medium">Destination</th>
                <th className="px-4 py-3 font-medium">Payment</th>
                <th className="px-4 py-3 font-medium">Delivery</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE7D8]">
              {orders.map((ord) => {
                const totalQty = ord.items.reduce((s, it) => s + it.qty, 0);
                return (
                  <tr key={ord.id} className="hover:bg-[#FAF7F2]/60">
                    <td className="px-4 py-3 align-top">
                      <p className="font-medium tabular-nums text-[#14120F]">{ord.reference}</p>
                      <p className="mt-0.5 text-[0.65rem] tabular-nums text-[#6E6254]">
                        {formatAdminDate(ord.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <p className="font-medium text-[#14120F]">{ord.customer.fullName || 'Client'}</p>
                      <p className="text-[0.65rem] text-[#594630]">{ord.customer.email}</p>
                      <p className="text-[0.65rem] text-[#6E6254]">{ord.customer.phone}</p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <p className="text-[#14120F]">
                        {ord.items[0]?.name || 'Custom Order'}
                        {ord.items.length > 1 ? ` +${ord.items.length - 1}` : ''}
                      </p>
                      <p className="text-[0.65rem] text-[#6E6254]">
                        {totalQty} piece{totalQty === 1 ? '' : 's'}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top text-[#594630]">
                      {ord.customer.city}, {ord.customer.country}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <p className="text-[0.65rem] uppercase tracking-[0.1em] text-[#14120F]">
                        {ord.paymentStatus.replace(/_/g, ' ')}
                      </p>
                      <p className="mt-0.5 text-[0.62rem] text-[#6E6254] max-w-[160px] truncate">
                        {ord.paymentMethod}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <span
                        className={`inline-block border px-2 py-0.5 text-[0.58rem] uppercase tracking-[0.12em] ${
                          ord.status === 'cancelled' || ord.status === 'rejected'
                            ? 'border-[#9E3B46] text-[#8A2331]'
                            : ord.status === 'delivered'
                              ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                              : 'border-[#C2A477] text-[#594630]'
                        }`}
                      >
                        {ord.status}
                      </span>
                      {ord.trackingNumber && (
                        <p className="mt-1 text-[0.62rem] tabular-nums text-[#6E6254]">
                          {ord.courierName ? `${ord.courierName} · ` : ''}
                          {ord.trackingNumber}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top text-right font-medium tabular-nums text-[#14120F]">
                      {ord.formattedTotal || formatUsd(ord.totalUsd)}
                    </td>
                    <td className="px-4 py-3 align-top text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openOrder(ord)}
                          className="border border-[#14120F] px-2.5 py-1.5 text-[0.6rem] uppercase tracking-[0.12em] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
                        >
                          Manage
                        </button>
                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(ord)}
                          aria-label={`Invoice for ${ord.reference}`}
                          className="border border-[#D4D0C8] p-1.5 text-[#594630] hover:border-[#14120F] cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Order Detail & Fulfillment Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#14120F]/65">
          <div className="h-full w-full max-w-2xl overflow-y-auto border-l border-[#C2A477] bg-[#F8F4EC] p-6 md:p-8 text-[#14120F]">
            <div className="flex items-start justify-between border-b border-[#E8DCC8] pb-4">
              <div>
                <p className="eyebrow text-[0.58rem] text-[#806747]">Direct Order Record</p>
                <h3 className="mt-1 font-display text-3xl tabular-nums text-[#14120F]">
                  {selectedOrder.reference}
                </h3>
                <p className="mt-0.5 text-xs text-[#594630]">
                  Placed {formatAdminDateTime(selectedOrder.createdAt)} · {selectedOrder.paymentMethod}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="border border-[#D4D0C8] p-2 text-[#14120F] hover:border-[#14120F] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Client & Shipping Address */}
            <div className="mt-5 grid gap-4 sm:grid-cols-2 border border-[#E8DCC8] bg-white p-4 text-xs">
              <div>
                <p className="eyebrow text-[0.56rem] text-[#806747]">Client Profile</p>
                <p className="mt-1.5 font-medium text-[#14120F]">
                  {selectedOrder.customer.fullName}
                </p>
                <p className="mt-0.5 text-[#594630]">{selectedOrder.customer.email}</p>
                <p className="mt-0.5 text-[#594630]">{selectedOrder.customer.phone}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selectedOrder.customer.email && (
                    <a
                      href={`mailto:${selectedOrder.customer.email}?subject=${encodeURIComponent(
                        `Maison Shamima Order ${selectedOrder.reference}`
                      )}`}
                      className="inline-flex items-center gap-1 border border-[#D4D0C8] px-2.5 py-1 text-[0.6rem] text-[#14120F] hover:border-[#14120F]"
                    >
                      <Mail className="h-3 w-3" />
                      Email Client
                    </a>
                  )}
                  {(() => {
                    const waUrl = buildWhatsAppOrderUpdateUrl(selectedOrder, editStatus);
                    if (!waUrl) return null;
                    return (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 border border-[#C2A477] px-2.5 py-1 text-[0.6rem] text-[#594630] hover:border-[#14120F] hover:text-[#14120F]"
                      >
                        <MessageCircle className="h-3 w-3" />
                        Notify via WhatsApp
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    );
                  })()}
                </div>
              </div>

              <div>
                <p className="eyebrow text-[0.56rem] text-[#806747]">Delivery Destination</p>
                <p className="mt-1.5 text-[#14120F]">{selectedOrder.customer.address}</p>
                <p className="mt-0.5 text-[#594630]">
                  {selectedOrder.customer.city}
                  {selectedOrder.customer.postalCode ? ` · ${selectedOrder.customer.postalCode}` : ''}
                </p>
                <p className="mt-0.5 font-medium text-[#14120F]">{selectedOrder.customer.country}</p>
                {selectedOrder.notes && (
                  <p className="mt-2 border-t border-[#EFE7D8] pt-2 text-[0.7rem] italic text-[#594630]">
                    Client Note: “{selectedOrder.notes}”
                  </p>
                )}
              </div>
            </div>

            {/* Ordered Creations */}
            <div className="mt-5 border border-[#E8DCC8] bg-white p-4">
              <p className="eyebrow text-[0.56rem] text-[#806747]">
                Ordered Couture Pieces ({selectedOrder.items.length})
              </p>
              <div className="mt-3 divide-y divide-[#EFE7D8] text-xs">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-4 py-3">
                    <div>
                      <p className="font-medium text-[#14120F]">{item.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.68rem] text-[#594630]">
                        <span>Size: {item.size}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full border border-black/20"
                            style={{ backgroundColor: item.colourCode || '#14120F' }}
                          />
                          {item.colour}
                        </span>
                        <span>· Qty {item.qty}</span>
                      </div>
                      {item.customisationNote && (
                        <p className="mt-1 text-[0.66rem] text-[#806747]">
                          Customisation: {item.customisationNote}
                        </p>
                      )}
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-medium text-[#14120F]">{formatUsd(item.lineTotalUsd)}</p>
                      <p className="text-[0.65rem] text-[#6E6254]">
                        {formatUsd(item.unitPriceUsd)} each
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 border-t border-[#E8DCC8] pt-3 text-xs space-y-1">
                <div className="flex justify-between text-[#594630]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatUsd(selectedOrder.subtotalUsd)}</span>
                </div>
                {selectedOrder.discountAmountUsd > 0 && (
                  <div className="flex justify-between text-[#806747]">
                    <span>Privilege Code ({selectedOrder.discountCode})</span>
                    <span className="tabular-nums">-{formatUsd(selectedOrder.discountAmountUsd)}</span>
                  </div>
                )}
                <div className="flex justify-between font-medium text-[#14120F] text-sm pt-1">
                  <span>Order Total ({selectedOrder.currencyCode})</span>
                  <span className="tabular-nums">
                    {selectedOrder.formattedTotal || formatUsd(selectedOrder.totalUsd)}
                  </span>
                </div>
              </div>
            </div>

            {/* Fulfillment & Status Editor */}
            <form
              onSubmit={(e) => void handleSaveOrderUpdate(e)}
              className="mt-5 border border-[#E8DCC8] bg-white p-4 space-y-4 text-xs"
            >
              <div className="flex items-center gap-2 border-b border-[#EFE7D8] pb-2.5">
                <Truck className="h-4 w-4 text-[#806747]" />
                <p className="eyebrow text-[0.58rem] text-[#806747]">
                  Status, Payment &amp; Courier Dispatch
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="eyebrow text-[0.56rem] text-[#594630]">Order Status</span>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatusValue)}
                    className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="eyebrow text-[0.56rem] text-[#594630]">Payment Status</span>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) =>
                      setEditPaymentStatus(e.target.value as PaymentStatusValue)
                    }
                    className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                  >
                    {PAYMENT_STATUSES.map((p) => (
                      <option key={p} value={p}>
                        {p.replace(/_/g, ' ').toUpperCase()}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="eyebrow text-[0.56rem] text-[#594630]">Courier Service</span>
                  <input
                    type="text"
                    value={editCourier}
                    onChange={(e) => setEditCourier(e.target.value)}
                    placeholder="DHL Express / Aramex Couture"
                    className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                  />
                </label>

                <label className="block">
                  <span className="eyebrow text-[0.56rem] text-[#594630]">Tracking Number</span>
                  <input
                    type="text"
                    value={editTracking}
                    onChange={(e) => setEditTracking(e.target.value)}
                    placeholder="AWB-88912041"
                    className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="eyebrow text-[0.56rem] text-[#594630]">
                    Estimated Dispatch Window
                  </span>
                  <input
                    type="text"
                    value={editDispatch}
                    onChange={(e) => setEditDispatch(e.target.value)}
                    placeholder="5–7 business days via insured courier"
                    className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="eyebrow text-[0.56rem] text-[#594630]">
                    Internal Atelier Notes
                  </span>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Tailoring, beading verification, or private client instructions..."
                    className="mt-1 w-full border border-[#D4D0C8] bg-white px-3 py-2 text-xs text-[#14120F] outline-none focus:border-[#C2A477]"
                  />
                </label>
              </div>

              {(editStatus === 'cancelled' || editStatus === 'rejected') &&
                selectedOrder.status !== 'cancelled' &&
                selectedOrder.status !== 'rejected' && (
                  <p className="border border-[#C2A477] bg-[#FAF7F2] px-3 py-2 text-[0.7rem] text-[#594630]">
                    Cancelling or rejecting this order will automatically restore all ordered quantities back into active catalogue stock.
                  </p>
                )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE7D8] pt-3">
                <button
                  type="button"
                  onClick={() => setInvoiceOrder(selectedOrder)}
                  className="eyebrow inline-flex items-center gap-1.5 border border-[#C2A477] px-4 py-2 text-[0.58rem] text-[#594630] hover:border-[#14120F] hover:text-[#14120F] cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Invoice
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="eyebrow border border-[#D4D0C8] px-4 py-2 text-[0.58rem] text-[#594630] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="eyebrow border border-[#14120F] bg-[#14120F] px-5 py-2 text-[0.58rem] text-[#F8F4EC] hover:bg-[#2B251F] disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? 'Updating…' : 'Save Order Update'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Couture Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-[#14120F]/75 p-4 md:p-10 print:static print:bg-white print:p-0">
          <div className="w-full max-w-3xl bg-white p-8 md:p-12 text-[#14120F] border border-[#C2A477] print:border-0 print:p-0">
            <div className="mb-6 flex items-center justify-between border-b border-[#E8DCC8] pb-4 print:hidden">
              <span className="eyebrow text-[0.6rem] text-[#806747]">
                Client Tax &amp; Atelier Invoice Preview
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="eyebrow inline-flex items-center gap-1.5 border border-[#14120F] bg-[#14120F] px-4 py-2 text-[0.58rem] text-[#F8F4EC] cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceOrder(null)}
                  className="border border-[#D4D0C8] p-2 text-[#14120F] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-6 border-b border-[#14120F] pb-6">
              <div>
                <p className="text-[0.6rem] uppercase tracking-[0.35em] text-[#806747]">
                  MAISON SHAMIMA · شَمِيمَة
                </p>
                <h2 className="mt-1 font-display text-3xl text-[#14120F]">
                  International Luxury Abaya Couture
                </h2>
                <p className="mt-1 text-xs text-[#594630]">
                  concierge@maisonshamima.com · maisonshamima.com
                </p>
              </div>
              <div className="text-right">
                <p className="eyebrow text-[0.58rem] text-[#806747]">Couture Invoice</p>
                <p className="mt-1 font-display text-2xl tabular-nums text-[#14120F]">
                  {invoiceOrder.reference}
                </p>
                <p className="mt-0.5 text-xs text-[#594630]">
                  Issued {formatAdminDate(invoiceOrder.createdAt)}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-6 sm:grid-cols-2 text-xs">
              <div>
                <p className="eyebrow text-[0.56rem] text-[#806747]">Billed To</p>
                <p className="mt-1 font-medium text-[#14120F]">
                  {invoiceOrder.customer.fullName}
                </p>
                <p className="text-[#594630]">{invoiceOrder.customer.email}</p>
                <p className="text-[#594630]">{invoiceOrder.customer.phone}</p>
              </div>
              <div>
                <p className="eyebrow text-[0.56rem] text-[#806747]">Shipping Destination</p>
                <p className="mt-1 text-[#14120F]">{invoiceOrder.customer.address}</p>
                <p className="text-[#594630]">
                  {invoiceOrder.customer.city} {invoiceOrder.customer.postalCode}
                </p>
                <p className="text-[#14120F]">{invoiceOrder.customer.country}</p>
              </div>
            </div>

            <table className="mt-8 w-full border-t border-b border-[#14120F] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8DCC8] text-[0.58rem] uppercase tracking-[0.16em] text-[#806747]">
                  <th className="py-3">Creation</th>
                  <th className="py-3">Shade &amp; Size</th>
                  <th className="py-3 text-right">Qty</th>
                  <th className="py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7D8]">
                {invoiceOrder.items.map((it) => (
                  <tr key={it.id}>
                    <td className="py-3 font-medium text-[#14120F]">
                      {it.name}
                      {it.customisationNote ? (
                        <p className="mt-0.5 text-[0.68rem] font-normal text-[#594630]">
                          {it.customisationNote}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-3 text-[#594630]">
                      {it.colour} · {it.size}
                    </td>
                    <td className="py-3 text-right tabular-nums">{it.qty}</td>
                    <td className="py-3 text-right tabular-nums font-medium">
                      {formatUsd(it.lineTotalUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-6 ml-auto max-w-xs space-y-1.5 text-xs">
              <div className="flex justify-between text-[#594630]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatUsd(invoiceOrder.subtotalUsd)}</span>
              </div>
              {invoiceOrder.discountAmountUsd > 0 && (
                <div className="flex justify-between text-[#806747]">
                  <span>Privilege Discount ({invoiceOrder.discountCode})</span>
                  <span className="tabular-nums">-{formatUsd(invoiceOrder.discountAmountUsd)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#14120F] pt-2 text-sm font-medium text-[#14120F]">
                <span>Total ({invoiceOrder.currencyCode})</span>
                <span className="tabular-nums">
                  {invoiceOrder.formattedTotal || formatUsd(invoiceOrder.totalUsd)}
                </span>
              </div>
              <p className="pt-2 text-[0.66rem] text-[#594630]">
                Payment Method: {invoiceOrder.paymentMethod} ({invoiceOrder.paymentStatus.replace(/_/g, ' ')})
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
