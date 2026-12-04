import React, { useCallback, useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import {
  adminFetch,
  downloadAuthenticatedCsv,
  formatUsd,
  type AdminReportsPayload,
} from './AdminTypes';

interface AdminReportsSectionProps {
  token: string;
  showToast: (title: string, description?: string) => void;
}

export function AdminReportsSection({ token, showToast }: AdminReportsSectionProps) {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<AdminReportsPayload>({
    revenueSummary: {
      totalOrders: 0,
      netRevenueUsd: 0,
      discountsGrantedUsd: 0,
      avgOrderValueUsd: 0,
    },
    bestsellers: [],
    customerReport: [],
    inventoryReport: [],
  });

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (fromDate) qs.set('from', fromDate);
      if (toDate) qs.set('to', toDate);
      const res = await adminFetch<{ ok: boolean; reports: AdminReportsPayload }>(
        `/api/admin/reports?${qs.toString()}`,
        token
      );
      if (res.reports) {
        setReports(res.reports);
      }
    } catch (err) {
      showToast('Could not load reports', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [token, fromDate, toDate, showToast]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const exportCsv = async (type: 'bestsellers' | 'customers' | 'inventory') => {
    try {
      await downloadAuthenticatedCsv(
        `/api/admin/reports/export.csv?type=${type}`,
        `maison-shamima-${type}.csv`,
        token
      );
      showToast(`Exported ${type} CSV`);
    } catch (err) {
      showToast('Export failed', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8DCC8] pb-5">
        <div>
          <p className="eyebrow text-[0.6rem] text-[#806747]">Commercial &amp; Stock Analytics</p>
          <h2 className="mt-1 font-display text-3xl text-[#14120F]">
            Reports &amp; CSV Exports
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="Report start date"
            className="border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="Report end date"
            className="border border-[#D4D0C8] bg-white px-3 py-2 text-xs outline-none"
          />
          <button
            type="button"
            onClick={() => void loadReports()}
            disabled={loading}
            className="eyebrow inline-flex items-center gap-1.5 border border-[#D4D0C8] bg-white px-3.5 py-2 text-[0.58rem] text-[#594630] hover:border-[#14120F] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Apply
          </button>
        </div>
      </div>

      {/* Revenue Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-[#E8DCC8] bg-white p-4">
          <p className="eyebrow text-[0.56rem] text-[#806747]">Orders in Window</p>
          <p className="mt-2 font-display text-2xl tabular-nums text-[#14120F]">
            {reports.revenueSummary.totalOrders}
          </p>
        </div>
        <div className="border border-[#E8DCC8] bg-white p-4">
          <p className="eyebrow text-[0.56rem] text-[#806747]">Net Revenue (USD)</p>
          <p className="mt-2 font-display text-2xl tabular-nums text-[#14120F]">
            {formatUsd(reports.revenueSummary.netRevenueUsd)}
          </p>
        </div>
        <div className="border border-[#E8DCC8] bg-white p-4">
          <p className="eyebrow text-[0.56rem] text-[#806747]">Average Order Value</p>
          <p className="mt-2 font-display text-2xl tabular-nums text-[#14120F]">
            {formatUsd(reports.revenueSummary.avgOrderValueUsd)}
          </p>
        </div>
        <div className="border border-[#E8DCC8] bg-white p-4">
          <p className="eyebrow text-[0.56rem] text-[#806747]">Discounts Granted</p>
          <p className="mt-2 font-display text-2xl tabular-nums text-[#806747]">
            {formatUsd(reports.revenueSummary.discountsGrantedUsd)}
          </p>
        </div>
      </div>

      {/* Bestselling Abayas */}
      <section className="border border-[#E8DCC8] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE7D8] pb-3.5">
          <h3 className="font-display text-2xl text-[#14120F]">Bestselling Creations</h3>
          <button
            type="button"
            onClick={() => void exportCsv('bestsellers')}
            className="eyebrow inline-flex items-center gap-1.5 border border-[#14120F] px-3.5 py-1.5 text-[0.56rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
          >
            <Download className="h-3 w-3" />
            Bestsellers CSV
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          {reports.bestsellers.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#6E6254]">
              No completed unit sales recorded in this date window yet.
            </p>
          ) : (
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8DCC8] text-[0.56rem] uppercase tracking-[0.16em] text-[#806747]">
                  <th className="py-2.5 pr-4 font-medium">SKU</th>
                  <th className="py-2.5 pr-4 font-medium">Abaya Creation</th>
                  <th className="py-2.5 pr-4 text-right font-medium">Units Sold</th>
                  <th className="py-2.5 text-right font-medium">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7D8]">
                {reports.bestsellers.map((b) => (
                  <tr key={b.slug}>
                    <td className="py-2.5 pr-4 tabular-nums text-[#594630]">{b.sku || '—'}</td>
                    <td className="py-2.5 pr-4 font-medium text-[#14120F]">{b.product_name}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-[#14120F]">
                      {b.units_sold}
                    </td>
                    <td className="py-2.5 text-right font-medium tabular-nums text-[#14120F]">
                      {formatUsd(b.revenue_usd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Customer LTV + Inventory Valuation */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="border border-[#E8DCC8] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#EFE7D8] pb-3.5">
            <h3 className="font-display text-2xl text-[#14120F]">Top Clients</h3>
            <button
              type="button"
              onClick={() => void exportCsv('customers')}
              className="eyebrow inline-flex items-center gap-1.5 border border-[#14120F] px-3 py-1.5 text-[0.56rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
            >
              <Download className="h-3 w-3" />
              Clients CSV
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            {reports.customerReport.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6E6254]">
                No client spend recorded in this window yet.
              </p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8DCC8] text-[0.56rem] uppercase tracking-[0.16em] text-[#806747]">
                    <th className="py-2.5 pr-3 font-medium">Client</th>
                    <th className="py-2.5 pr-3 text-right font-medium">Orders</th>
                    <th className="py-2.5 text-right font-medium">Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE7D8]">
                  {reports.customerReport.map((c) => (
                    <tr key={c.email}>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-[#14120F]">{c.full_name}</p>
                        <p className="text-[0.65rem] text-[#6E6254]">{c.email}</p>
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{c.orders_count}</td>
                      <td className="py-2.5 text-right font-medium tabular-nums">
                        {formatUsd(c.total_spent_usd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section className="border border-[#E8DCC8] bg-white p-6">
          <div className="flex items-center justify-between border-b border-[#EFE7D8] pb-3.5">
            <h3 className="font-display text-2xl text-[#14120F]">Inventory Valuation</h3>
            <button
              type="button"
              onClick={() => void exportCsv('inventory')}
              className="eyebrow inline-flex items-center gap-1.5 border border-[#14120F] px-3 py-1.5 text-[0.56rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
            >
              <Download className="h-3 w-3" />
              Inventory CSV
            </button>
          </div>

          <div className="mt-4 overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8DCC8] text-[0.56rem] uppercase tracking-[0.16em] text-[#806747]">
                  <th className="py-2.5 pr-3 font-medium">Abaya</th>
                  <th className="py-2.5 pr-3 text-right font-medium">Stock</th>
                  <th className="py-2.5 text-right font-medium">Retail Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7D8]">
                {reports.inventoryReport.map((inv) => (
                  <tr key={inv.sku}>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-[#14120F]">{inv.name}</p>
                      <p className="text-[0.62rem] text-[#6E6254]">{inv.sku}</p>
                    </td>
                    <td className="py-2.5 pr-3 text-right tabular-nums">
                      <span
                        className={
                          inv.stock_qty <= inv.low_stock_threshold
                            ? 'text-[#8A2331] font-medium'
                            : ''
                        }
                      >
                        {inv.stock_qty}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-medium tabular-nums">
                      {formatUsd(inv.stock_value_usd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
