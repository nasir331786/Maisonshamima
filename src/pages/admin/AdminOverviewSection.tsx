import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, ArrowUpRight, RefreshCw } from 'lucide-react';
import {
  adminFetch,
  formatAdminDate,
  formatUsd,
  type AdminSectionId,
  type DashboardOverviewMetrics,
  type LowStockSummaryItem,
  type RecentOrderSummary,
  type SalesSeriesBucket,
} from './AdminTypes';

interface AdminOverviewSectionProps {
  token: string;
  onNavigateSection: (section: AdminSectionId) => void;
  showToast: (title: string, description?: string) => void;
}

type RangeFilter = 'daily' | 'weekly' | 'monthly';

export function AdminOverviewSection({
  token,
  onNavigateSection,
  showToast,
}: AdminOverviewSectionProps) {
  const [range, setRange] = useState<RangeFilter>('daily');
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<DashboardOverviewMetrics>({
    totalSalesUsd: 0,
    totalOrders: 0,
    pendingOrders: 0,
    processingOrders: 0,
    shippedOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    totalCustomers: 0,
    activeProducts: 0,
    lowStockProducts: 0,
  });
  const [salesSeries, setSalesSeries] = useState<SalesSeriesBucket[]>([]);
  const [lowStockList, setLowStockList] = useState<LowStockSummaryItem[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrderSummary[]>([]);

  const loadDashboard = useCallback(
    async (selectedRange: RangeFilter) => {
      setLoading(true);
      try {
        const res = await adminFetch<{
          ok: boolean;
          overview: DashboardOverviewMetrics;
          salesSeries: SalesSeriesBucket[];
          lowStockList: LowStockSummaryItem[];
          recentOrders: RecentOrderSummary[];
        }>(`/api/admin/dashboard?range=${selectedRange}`, token);

        setOverview(res.overview);
        setSalesSeries(res.salesSeries || []);
        setLowStockList(res.lowStockList || []);
        setRecentOrders(res.recentOrders || []);
      } catch (err) {
        showToast(
          'Could not refresh overview',
          err instanceof Error ? err.message : undefined
        );
      } finally {
        setLoading(false);
      }
    },
    [token, showToast]
  );

  useEffect(() => {
    void loadDashboard(range);
  }, [loadDashboard, range]);

  const maxSales = Math.max(1, ...salesSeries.map((s) => s.salesUsd));

  const kpiCards: { label: string; value: string; accent?: string }[] = [
    {
      label: 'Total Sales (Net USD)',
      value: formatUsd(overview.totalSalesUsd),
      accent: 'text-[#14120F]',
    },
    { label: 'Total Orders', value: String(overview.totalOrders) },
    { label: 'Pending Orders', value: String(overview.pendingOrders) },
    { label: 'Processing / Packed', value: String(overview.processingOrders) },
    { label: 'Shipped Orders', value: String(overview.shippedOrders) },
    { label: 'Delivered Orders', value: String(overview.deliveredOrders) },
    { label: 'Cancelled Orders', value: String(overview.cancelledOrders) },
    { label: 'Total Clients', value: String(overview.totalCustomers) },
    { label: 'Active Abayas', value: String(overview.activeProducts) },
    {
      label: 'Low Stock Alerts',
      value: String(overview.lowStockProducts),
      accent: overview.lowStockProducts > 0 ? 'text-[#8A2331]' : 'text-[#14120F]',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8DCC8] pb-5">
        <div>
          <p className="eyebrow text-[0.6rem] text-[#806747]">Live Atelier Intelligence</p>
          <h2 className="mt-1 font-display text-3xl text-[#14120F]">Dashboard Overview</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['daily', 'weekly', 'monthly'] as RangeFilter[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setRange(item)}
              className={`eyebrow border px-3.5 py-2 text-[0.58rem] transition-colors cursor-pointer ${
                range === item
                  ? 'border-[#14120F] bg-[#14120F] text-[#F8F4EC]'
                  : 'border-[#D4D0C8] bg-white text-[#594630] hover:border-[#14120F]'
              }`}
            >
              {item}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void loadDashboard(range)}
            disabled={loading}
            className="eyebrow inline-flex items-center gap-1.5 border border-[#D4D0C8] bg-white px-3.5 py-2 text-[0.58rem] text-[#594630] hover:border-[#14120F] hover:text-[#14120F] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* 10 Live KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            className="border border-[#E8DCC8] bg-white p-4 transition-colors hover:border-[#C2A477]"
          >
            <p className="eyebrow text-[0.54rem] text-[#806747]">{kpi.label}</p>
            <p
              className={`mt-2.5 font-display text-2xl font-normal tabular-nums ${
                kpi.accent || 'text-[#14120F]'
              }`}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sales Overview Chart + Low Stock Alerts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="border border-[#E8DCC8] bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#EFE7D8] pb-3.5">
            <div>
              <p className="eyebrow text-[0.56rem] text-[#806747]">Revenue Trajectory</p>
              <h3 className="mt-1 font-display text-2xl text-[#14120F]">
                Sales Overview ({range})
              </h3>
            </div>
            <span className="text-xs tabular-nums text-[#594630]">
              {salesSeries.reduce((sum, b) => sum + b.orders, 0)} orders in window
            </span>
          </div>

          <div className="mt-6">
            {salesSeries.length === 0 ? (
              <p className="py-16 text-center text-xs text-[#6E6254]">
                No recorded sales data in this period yet.
              </p>
            ) : (
              <div className="flex h-52 items-end gap-2 border-b border-[#E8DCC8] pb-2 pt-6">
                {salesSeries.map((bucket) => {
                  const pct = Math.max(
                    bucket.salesUsd > 0 ? 8 : 2,
                    Math.round((bucket.salesUsd / maxSales) * 100)
                  );
                  return (
                    <div
                      key={bucket.label}
                      className="group flex flex-1 flex-col items-center justify-end gap-2 h-full"
                    >
                      <div className="text-[0.6rem] tabular-nums text-[#594630] opacity-0 transition-opacity group-hover:opacity-100">
                        {formatUsd(bucket.salesUsd)}
                      </div>
                      <div
                        title={`${bucket.label}: ${formatUsd(bucket.salesUsd)} (${bucket.orders} orders)`}
                        style={{ height: `${pct}%` }}
                        className={`w-full max-w-[38px] transition-colors ${
                          bucket.salesUsd > 0
                            ? 'bg-[#14120F] group-hover:bg-[#C2A477]'
                            : 'bg-[#EFE7D8]'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            )}
            {salesSeries.length > 0 && (
              <div className="mt-2 flex gap-2">
                {salesSeries.map((bucket) => (
                  <div
                    key={bucket.label}
                    className="flex-1 truncate text-center text-[0.58rem] tabular-nums text-[#6E6254]"
                  >
                    {bucket.label}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Low Stock Alert Panel */}
        <section className="border border-[#E8DCC8] bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#EFE7D8] pb-3.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#806747]" />
              <h3 className="font-display text-2xl text-[#14120F]">Low-Stock Creations</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('inventory')}
              className="eyebrow inline-flex items-center gap-1 text-[0.56rem] text-[#806747] hover:text-[#14120F] cursor-pointer"
            >
              Manage Stock
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-4 divide-y divide-[#EFE7D8]">
            {lowStockList.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#6E6254]">
                All active abayas are safely above low-stock thresholds.
              </p>
            ) : (
              lowStockList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#14120F]">{item.name}</p>
                    <p className="mt-0.5 text-[0.65rem] tabular-nums text-[#6E6254]">
                      {item.sku} · Threshold {item.low_stock_threshold}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 border px-2.5 py-1 text-[0.62rem] tabular-nums ${
                      item.stock_qty === 0
                        ? 'border-[#9E3B46] text-[#8A2331]'
                        : 'border-[#C2A477] text-[#594630]'
                    }`}
                  >
                    {item.stock_qty} left
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Recent Direct Orders Table */}
      <section className="border border-[#E8DCC8] bg-white p-6">
        <div className="flex items-center justify-between border-b border-[#EFE7D8] pb-3.5">
          <div>
            <p className="eyebrow text-[0.56rem] text-[#806747]">Client Activity</p>
            <h3 className="mt-1 font-display text-2xl text-[#14120F]">Recent Orders</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('orders')}
            className="eyebrow inline-flex items-center gap-1 border border-[#14120F] px-3.5 py-2 text-[0.58rem] text-[#14120F] hover:bg-[#14120F] hover:text-[#F8F4EC] cursor-pointer"
          >
            All Orders
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          {recentOrders.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#6E6254]">
              No customer orders have been placed yet. Real storefront orders will appear here automatically.
            </p>
          ) : (
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8DCC8] text-[0.58rem] uppercase tracking-[0.18em] text-[#806747]">
                  <th className="py-3 pr-4 font-medium">Reference</th>
                  <th className="py-3 pr-4 font-medium">Client</th>
                  <th className="py-3 pr-4 font-medium">Date</th>
                  <th className="py-3 pr-4 font-medium">Order Status</th>
                  <th className="py-3 pr-4 font-medium">Payment</th>
                  <th className="py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7D8]">
                {recentOrders.map((ord) => (
                  <tr
                    key={ord.id}
                    onClick={() => onNavigateSection('orders')}
                    className="cursor-pointer transition-colors hover:bg-[#FAF7F2]"
                  >
                    <td className="py-3 pr-4 font-medium tabular-nums text-[#14120F]">
                      {ord.reference}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="text-[#14120F]">{ord.customerName}</p>
                      <p className="text-[0.65rem] text-[#6E6254]">{ord.customerEmail}</p>
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-[#594630]">
                      {formatAdminDate(ord.createdAt)}
                    </td>
                    <td className="py-3 pr-4">
                      <span className="border border-[#D4D0C8] px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.12em] text-[#14120F]">
                        {ord.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="text-[0.68rem] uppercase tracking-[0.1em] text-[#594630]">
                        {ord.paymentStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 text-right font-medium tabular-nums text-[#14120F]">
                      {ord.formattedTotal || formatUsd(ord.totalUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
