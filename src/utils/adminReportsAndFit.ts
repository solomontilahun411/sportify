import type { Order, Product, User } from '../types/store';
import { computeCustomerSummaries } from './storeAnalytics';
import { classifyInventoryStatus, LOW_STOCK_THRESHOLD } from './storeLogic';

export function escapeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  // Neutralize spreadsheet formula injection (CSV/Excel CWE-1236)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvDocument(headers: string[], rows: unknown[][]): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  // UTF-8 BOM ensures Excel opens Unicode/Amharic text cleanly
  return `\uFEFF${lines.join('\r\n')}`;
}

export function buildOrdersCsv(orders: Order[]): string {
  const headers = [
    'Order ID',
    'Date',
    'Customer Name',
    'Email',
    'Phone',
    'City',
    'Status',
    'Payment Method',
    'Payment Status',
    'Items Count',
    'Coupon',
    'Subtotal',
    'Discount',
    'Shipping',
    'Total',
    'Tracking Number',
    'Gift Note',
  ];

  const rows = orders.map((order) => [
    order.id,
    order.createdAt,
    order.customerName,
    order.customerEmail,
    order.shippingAddress.phone,
    order.shippingAddress.city,
    order.status,
    order.paymentMethod,
    order.paymentStatus,
    order.items.reduce((sum, item) => sum + item.quantity, 0),
    order.couponCode ?? '',
    order.subtotal.toFixed(2),
    order.discount.toFixed(2),
    order.shipping.toFixed(2),
    order.total.toFixed(2),
    order.trackingNumber,
    order.giftNote ?? '',
  ]);

  return buildCsvDocument(headers, rows);
}

export function buildCustomersCsv(users: User[], orders: Order[]): string {
  const summaries = computeCustomerSummaries(users, orders);
  const headers = [
    'Customer Name',
    'Email',
    'Role',
    'Member Since',
    'Orders Count',
    'Total Spent',
    'Last Order Date',
    'Club Points',
  ];

  const rows = summaries.map((c) => [
    c.name,
    c.email,
    c.role,
    c.memberSince,
    c.orderCount,
    c.totalSpent.toFixed(2),
    c.lastOrderDate ?? '',
    c.clubPoints,
  ]);

  return buildCsvDocument(headers, rows);
}

export function buildInventoryCsv(products: Product[]): string {
  const headers = [
    'SKU',
    'Product Name',
    'Category',
    'Sport',
    'Gender',
    'Price',
    'Original Price',
    'Stock Units',
    'Inventory Value',
    'Stock Status',
  ];

  const rows = products.map((p) => [
    p.sku,
    p.name,
    p.categoryLabel,
    p.sportLabel,
    p.gender,
    p.price.toFixed(2),
    p.originalPrice ? p.originalPrice.toFixed(2) : '',
    p.stock,
    (p.price * p.stock).toFixed(2),
    classifyInventoryStatus(p.stock),
  ]);

  return buildCsvDocument(headers, rows);
}

export function buildSummaryReportCsv(
  products: Product[],
  orders: Order[],
  users: User[]
): string {
  const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
  const cancelledOrders = orders.filter((o) => o.status === 'Cancelled');
  const grossRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const avgOrderValue = activeOrders.length > 0 ? grossRevenue / activeOrders.length : 0;
  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
  const inventoryValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);
  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD).length;
  const outOfStockCount = products.filter((p) => p.stock <= 0).length;
  const customerCount = computeCustomerSummaries(users, orders).length;

  const headers = ['Metric', 'Value'];
  const rows: unknown[][] = [
    ['Report Generated', new Date().toISOString().slice(0, 10)],
    ['Total Orders', orders.length],
    ['Active Orders', activeOrders.length],
    ['Cancelled Orders', cancelledOrders.length],
    ['Gross Revenue (USD)', grossRevenue.toFixed(2)],
    ['Average Order Value (USD)', avgOrderValue.toFixed(2)],
    ['Total Customers (Accounts + Guests)', customerCount],
    ['Total Product SKUs', products.length],
    ['Total Inventory Units', totalUnits],
    ['Inventory Retail Value (USD)', inventoryValue.toFixed(2)],
    ['Low Stock SKUs', lowStockCount],
    ['Out of Stock SKUs', outOfStockCount],
  ];

  return buildCsvDocument(headers, rows);
}

export function buildStockAlertsCsv(alerts: StockAlertEntry[]): string {
  const headers = ['Alert ID', 'Product Name', 'SKU', 'Size', 'Customer Email', 'Requested At'];
  const rows = alerts.map((a) => [
    a.id,
    a.productName,
    a.productSku,
    a.size,
    a.email,
    a.createdAt,
  ]);
  return buildCsvDocument(headers, rows);
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const safeName = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ---------- Smart Size Finder ----------

export type FitPreference = 'slim' | 'regular' | 'relaxed';

export interface SizeRecommendation {
  recommended: string;
  matchedInProduct: boolean;
  euEstimate?: string;
  note: string;
}

const ADULT_FOOTWEAR_MAP = [
  { cm: 24.0, us: 'US 6', eu: '38.5' },
  { cm: 25.0, us: 'US 7', eu: '40' },
  { cm: 26.0, us: 'US 8', eu: '41' },
  { cm: 27.0, us: 'US 9', eu: '42.5' },
  { cm: 28.0, us: 'US 10', eu: '44' },
  { cm: 29.0, us: 'US 11', eu: '45' },
  { cm: 30.0, us: 'US 12', eu: '46' },
  { cm: 31.0, us: 'US 13', eu: '47.5' },
];

const KIDS_FOOTWEAR_MAP = [
  { cm: 20.0, us: 'US 1Y', eu: '32' },
  { cm: 21.0, us: 'US 2Y', eu: '33.5' },
  { cm: 22.0, us: 'US 3Y', eu: '35' },
  { cm: 23.0, us: 'US 4Y', eu: '36' },
  { cm: 23.5, us: 'US 5Y', eu: '37.5' },
  { cm: 24.0, us: 'US 6Y', eu: '38.5' },
];

export function convertInchesToCm(inches: number): number {
  return Math.round(inches * 2.54 * 10) / 10;
}

function normalizeSizeToken(size: string): string {
  return size.trim().toUpperCase().replace(/\s+/g, ' ');
}

function matchAvailableSize(target: string, availableSizes: string[]): string | null {
  const normTarget = normalizeSizeToken(target);
  const direct = availableSizes.find((s) => normalizeSizeToken(s) === normTarget);
  if (direct) return direct;
  const bareTarget = normTarget.replace(/^US\s+/, '');
  const bareMatch = availableSizes.find(
    (s) => normalizeSizeToken(s).replace(/^US\s+/, '') === bareTarget
  );
  return bareMatch ?? null;
}

export function recommendFootwearSize(
  footLengthCm: number,
  isKids: boolean,
  availableSizes: string[]
): SizeRecommendation {
  const table = isKids ? KIDS_FOOTWEAR_MAP : ADULT_FOOTWEAR_MAP;
  const safeCm = Number.isFinite(footLengthCm) ? footLengthCm : table[0].cm;
  // Pick the first size whose foot length >= measured length (+0.2cm tolerance for thick socks)
  const entry =
    table.find((row) => safeCm <= row.cm + 0.2) ?? table[table.length - 1];

  const matched = matchAvailableSize(entry.us, availableSizes);
  if (matched) {
    return {
      recommended: matched,
      matchedInProduct: true,
      euEstimate: entry.eu,
      note:
        safeCm > table[table.length - 1].cm
          ? 'Largest available size selected for your measurement.'
          : 'True-to-size fit based on heel-to-toe length.',
    };
  }

  return {
    recommended: entry.us,
    matchedInProduct: false,
    euEstimate: entry.eu,
    note: `${entry.us} (EU ${entry.eu}) fits best, though it is not listed for this item.`,
  };
}

const APPAREL_ORDER = ['XS', 'S', 'M', 'L', 'XL'] as const;

export function recommendApparelSize(
  heightCm: number,
  weightKg: number,
  fitPreference: FitPreference,
  availableSizes: string[]
): SizeRecommendation {
  const h = Number.isFinite(heightCm) ? Math.max(130, Math.min(220, heightCm)) : 172;
  const w = Number.isFinite(weightKg) ? Math.max(35, Math.min(160, weightKg)) : 70;

  // Weighted frame index combining stature and mass
  const score = w * 0.85 + (h - 150) * 0.55;
  let idx = 2; // M default
  if (score < 58) idx = 0; // XS
  else if (score < 68) idx = 1; // S
  else if (score < 80) idx = 2; // M
  else if (score < 92) idx = 3; // L
  else idx = 4; // XL

  if (fitPreference === 'slim') idx = Math.max(0, idx - 1);
  if (fitPreference === 'relaxed') idx = Math.min(APPAREL_ORDER.length - 1, idx + 1);

  const ideal = APPAREL_ORDER[idx];
  const matched = matchAvailableSize(ideal, availableSizes);
  if (matched) {
    return {
      recommended: matched,
      matchedInProduct: true,
      note:
        fitPreference === 'slim'
          ? 'Adjusted one step closer for a streamlined athletic fit.'
          : fitPreference === 'relaxed'
            ? 'Adjusted one step roomier for relaxed layering.'
            : 'Balanced everyday athletic fit for your height and weight.',
    };
  }

  return {
    recommended: ideal,
    matchedInProduct: false,
    note: `Size ${ideal} matches your profile, though it is not available on this item.`,
  };
}

// ---------- Back-in-Stock Alert Persistence ----------

export interface StockAlertEntry {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  size: string;
  email: string;
  createdAt: string;
}

export const STOCK_ALERTS_STORAGE_KEY = 'sportify_stock_alerts_v1';

export function isValidAlertEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean);
}

export function addStockAlertEntry(
  existing: StockAlertEntry[],
  input: {
    productId: string;
    productName: string;
    productSku: string;
    size: string;
    email: string;
  }
): {
  ok: boolean;
  reason?: 'invalid_email' | 'duplicate';
  entries: StockAlertEntry[];
  added?: StockAlertEntry;
} {
  const cleanEmail = input.email.trim().toLowerCase();
  if (!isValidAlertEmail(cleanEmail)) {
    return { ok: false, reason: 'invalid_email', entries: existing };
  }
  const cleanSize = input.size.trim() || 'One Size';
  const duplicate = existing.some(
    (entry) =>
      entry.productId === input.productId &&
      entry.size === cleanSize &&
      entry.email === cleanEmail
  );
  if (duplicate) {
    return { ok: false, reason: 'duplicate', entries: existing };
  }

  const added: StockAlertEntry = {
    id: `alert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    productId: input.productId,
    productName: input.productName,
    productSku: input.productSku,
    size: cleanSize,
    email: cleanEmail,
    createdAt: new Date().toISOString().slice(0, 10),
  };

  return {
    ok: true,
    entries: [added, ...existing],
    added,
  };
}

export function removeStockAlertEntry(
  existing: StockAlertEntry[],
  id: string
): StockAlertEntry[] {
  return existing.filter((entry) => entry.id !== id);
}

export function loadStockAlerts(): StockAlertEntry[] {
  try {
    const raw = localStorage.getItem(STOCK_ALERTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StockAlertEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveStockAlerts(entries: StockAlertEntry[]): void {
  try {
    localStorage.setItem(STOCK_ALERTS_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage errors
  }
}
