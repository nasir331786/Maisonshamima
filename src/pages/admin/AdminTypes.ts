export type AdminRole = 'super_admin' | 'manager' | 'staff';

export type AdminSectionId =
  | 'overview'
  | 'products'
  | 'orders'
  | 'inventory'
  | 'customers'
  | 'discounts'
  | 'content'
  | 'enquiries'
  | 'reports'
  | 'team';

export interface AdminUserSession {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
}

export interface DashboardOverviewMetrics {
  totalSalesUsd: number;
  totalOrders: number;
  pendingOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalCustomers: number;
  activeProducts: number;
  lowStockProducts: number;
}

export interface SalesSeriesBucket {
  label: string;
  salesUsd: number;
  orders: number;
}

export interface LowStockSummaryItem {
  id: string;
  slug: string;
  sku: string;
  name: string;
  status: string;
  stock_qty: number;
  low_stock_threshold: number;
}

export interface RecentOrderSummary {
  id: string;
  reference: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalUsd: number;
  formattedTotal: string;
  customerName: string;
  customerEmail: string;
  createdAt: string;
}

export type OrderStatusValue =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'rejected';

export type PaymentStatusValue =
  | 'pending'
  | 'awaiting_invoice'
  | 'paid'
  | 'refunded'
  | 'failed';

export interface AdminOrderLineItem {
  id: string;
  slug: string;
  name: string;
  sku: string;
  size: string;
  qty: number;
  colour: string;
  colourCode: string;
  unitPriceUsd: number;
  lineTotalUsd: number;
  customisationNote: string;
}

export interface AdminOrderRecord {
  id: string;
  reference: string;
  customerId: string | null;
  status: OrderStatusValue;
  paymentStatus: PaymentStatusValue;
  paymentMethod: string;
  currencyCode: string;
  discountCode: string | null;
  discountAmountUsd: number;
  subtotalUsd: number;
  totalUsd: number;
  formattedTotal: string;
  customer: {
    fullName?: string;
    email?: string;
    phone?: string;
    country?: string;
    city?: string;
    postalCode?: string;
    address?: string;
  };
  notes: string;
  internalNotes: string;
  courierName: string;
  trackingNumber: string;
  deliveryStatus: string;
  estimatedDispatch: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: AdminOrderLineItem[];
}

export interface AdminInventoryItem {
  product_id: string;
  slug: string;
  sku: string;
  name: string;
  category: string;
  status: string;
  stock_qty: number;
  low_stock_threshold: number;
  updated_at: string | null;
}

export interface AdminInventoryMovement {
  id: string;
  product_id: string;
  product_name: string;
  sku: string;
  delta_qty: number;
  balance_after: number;
  reason: string;
  reference_id: string | null;
  actor_email: string | null;
  created_at: string;
}

export interface AdminCustomerRecord {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  country: string;
  city: string;
  postalCode: string;
  address: string;
  notes: string;
  tags: string;
  orderCount: number;
  totalSpentUsd: number;
  lastOrderAt: string | null;
  enquiryCount: number;
  createdAt: string;
}

export interface AdminDiscountRecord {
  id: string;
  code: string;
  title: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  minOrderUsd: number;
  usageLimit: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AdminEnquiryRecord {
  id: string;
  reference: string;
  kind: 'bespoke' | 'contact' | 'wholesale' | 'chat' | 'order';
  status: 'received' | 'in_review' | 'responded' | 'closed';
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  country: string;
  garment: string;
  subject: string;
  message: string;
  details: Record<string, string>;
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface WhatsAppBusinessConfig {
  enabled: boolean;
  approved: boolean;
  phoneNumberId: string;
  businessAccountId: string;
  hasToken: boolean;
}

export interface AdminReportsPayload {
  revenueSummary: {
    totalOrders: number;
    netRevenueUsd: number;
    discountsGrantedUsd: number;
    avgOrderValueUsd: number;
  };
  bestsellers: Array<{
    slug: string;
    product_name: string;
    sku: string;
    units_sold: number;
    revenue_usd: number;
  }>;
  customerReport: Array<{
    full_name: string;
    email: string;
    country: string;
    city: string;
    orders_count: number;
    total_spent_usd: number;
  }>;
  inventoryReport: Array<{
    sku: string;
    name: string;
    category: string;
    status: string;
    price_usd: number;
    stock_qty: number;
    low_stock_threshold: number;
    stock_value_usd: number;
  }>;
}

export interface AdminTeamMember {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminActivityLog {
  id: string;
  actor_email: string;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
}

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super Admin',
  manager: 'Atelier Manager',
  staff: 'Clienteling Staff',
};

export function formatUsd(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatAdminDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatAdminDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function adminFetch<T>(
  url: string,
  token: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(url, { ...init, headers });
  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    parsed = {};
  }
  if (!res.ok) {
    throw new Error(
      typeof parsed.error === 'string' && parsed.error
        ? parsed.error
        : `Request failed (${res.status})`
    );
  }
  return parsed as T;
}

export async function uploadAdminMedia(
  file: File,
  kind: 'image' | 'video',
  token: string
): Promise<{ url: string; mimeType: string }> {
  const buffer = await file.arrayBuffer();
  const res = await fetch('/api/admin/media/upload', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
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
    throw new Error(data.error || 'Media upload failed.');
  }
  return { url: data.url, mimeType: data.mimeType || '' };
}

export async function downloadAuthenticatedCsv(
  url: string,
  filename: string,
  token: string
): Promise<void> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Export failed (${res.status})`);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objectUrl);
}
