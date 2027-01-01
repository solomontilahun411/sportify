import type { Gender, Product, ProductCategory, SportSlug } from '../types/store';
import { buildCsvDocument } from './adminReportsAndFit';
import { sanitizeImageUrl } from './productQaAndPayments';

export type BulkOrderStatus = 'new' | 'quoted' | 'approved' | 'completed' | 'declined';

export interface BulkOrderTier {
  minQty: number;
  label: string;
  discountPercent: number;
}

export const BULK_DISCOUNT_TIERS: BulkOrderTier[] = [
  { minQty: 10, label: '10–24 items', discountPercent: 10 },
  { minQty: 25, label: '25–49 items', discountPercent: 15 },
  { minQty: 50, label: '50–99 items', discountPercent: 20 },
  { minQty: 100, label: '100+ items', discountPercent: 25 },
];

export const BULK_MIN_QUANTITY = 10;
export const BULK_MAX_QUANTITY = 10000;

export interface BulkOrderInquiry {
  id: string;
  referenceCode: string;
  organizationName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  city: string;
  productCategory: string;
  quantity: number;
  unitPriceEstimate: number;
  discountPercent: number;
  estimatedTotal: number;
  quotedTotal?: number;
  sizeBreakdown: string;
  customizationNotes: string;
  targetDate: string;
  status: BulkOrderStatus;
  adminNotes: string;
  createdAt: string;
}

export const BULK_INQUIRIES_STORAGE_KEY = 'sportify_bulk_inquiries_v1';

export function getBulkDiscountPercent(quantity: number): number {
  const qty = Math.floor(Number(quantity) || 0);
  if (qty >= 100) return 25;
  if (qty >= 50) return 20;
  if (qty >= 25) return 15;
  if (qty >= 10) return 10;
  return 0;
}

export function computeBulkQuote(
  quantity: number,
  unitPriceUsd: number
): {
  quantity: number;
  unitPriceUsd: number;
  subtotalUsd: number;
  discountPercent: number;
  savingsUsd: number;
  estimatedTotalUsd: number;
} {
  const safeQty = Math.max(0, Math.floor(Number(quantity) || 0));
  const safeUnit = Math.max(0, Number.isFinite(unitPriceUsd) ? unitPriceUsd : 0);
  const subtotalUsd = Math.round(safeQty * safeUnit * 100) / 100;
  const discountPercent = getBulkDiscountPercent(safeQty);
  const savingsUsd = Math.round(subtotalUsd * (discountPercent / 100) * 100) / 100;
  const estimatedTotalUsd = Math.max(0, Math.round((subtotalUsd - savingsUsd) * 100) / 100);
  return {
    quantity: safeQty,
    unitPriceUsd: safeUnit,
    subtotalUsd,
    discountPercent,
    savingsUsd,
    estimatedTotalUsd,
  };
}

export function loadBulkInquiries(): BulkOrderInquiry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BULK_INQUIRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as BulkOrderInquiry[]) : [];
  } catch {
    return [];
  }
}

export function saveBulkInquiries(entries: BulkOrderInquiry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BULK_INQUIRIES_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function createBulkInquiry(
  existing: BulkOrderInquiry[],
  input: {
    organizationName: string;
    contactName: string;
    contactEmail: string;
    contactPhone?: string;
    city?: string;
    productCategory?: string;
    quantity: number;
    unitPriceEstimate: number;
    sizeBreakdown?: string;
    customizationNotes?: string;
    targetDate?: string;
  }
):
  | { ok: true; entries: BulkOrderInquiry[]; added: BulkOrderInquiry }
  | { ok: false; error: string } {
  const organizationName = input.organizationName.trim().slice(0, 160);
  const contactName = input.contactName.trim().slice(0, 120);
  const contactEmail = input.contactEmail.trim().toLowerCase();
  const quantity = Math.floor(Number(input.quantity) || 0);
  const unitPriceEstimate = Math.round((Number(input.unitPriceEstimate) || 0) * 100) / 100;

  if (organizationName.length < 2) {
    return { ok: false, error: 'Please enter your club, school, or company name.' };
  }
  if (contactName.length < 2) {
    return { ok: false, error: 'Please enter a contact person name.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    return { ok: false, error: 'Please enter a valid contact email address.' };
  }
  if (quantity < BULK_MIN_QUANTITY || quantity > BULK_MAX_QUANTITY) {
    return {
      ok: false,
      error: `Wholesale quantity must be between ${BULK_MIN_QUANTITY} and ${BULK_MAX_QUANTITY}.`,
    };
  }
  if (unitPriceEstimate <= 0 || unitPriceEstimate > 5000) {
    return { ok: false, error: 'Unit price estimate must be between $0.01 and $5,000.' };
  }

  const quote = computeBulkQuote(quantity, unitPriceEstimate);
  const suffix = Math.floor(100000 + Math.random() * 899999)
    .toString(16)
    .toUpperCase()
    .slice(0, 6);
  const added: BulkOrderInquiry = {
    id: `blk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    referenceCode: `BLK-${suffix}`,
    organizationName,
    contactName,
    contactEmail,
    contactPhone: (input.contactPhone ?? '').trim().slice(0, 40),
    city: (input.city ?? 'Addis Ababa').trim().slice(0, 100) || 'Addis Ababa',
    productCategory: (input.productCategory ?? 'Team Apparel').trim().slice(0, 80) || 'Team Apparel',
    quantity: quote.quantity,
    unitPriceEstimate: quote.unitPriceUsd,
    discountPercent: quote.discountPercent,
    estimatedTotal: quote.estimatedTotalUsd,
    sizeBreakdown: (input.sizeBreakdown ?? '').trim().slice(0, 300),
    customizationNotes: (input.customizationNotes ?? '').trim().slice(0, 1500),
    targetDate: (input.targetDate ?? '').trim().slice(0, 40),
    status: 'new',
    adminNotes: '',
    createdAt: new Date().toISOString().slice(0, 10),
  };

  return { ok: true, entries: [added, ...existing], added };
}

export function buildBulkInquiriesCsv(entries: BulkOrderInquiry[]): string {
  const headers = [
    'Reference',
    'Date',
    'Organization',
    'Contact',
    'Email',
    'Phone',
    'City',
    'Category',
    'Qty',
    'Unit Est. (USD)',
    'Tier Discount %',
    'Est. Total (USD)',
    'Quoted Total (USD)',
    'Status',
    'Sizes',
    'Notes',
  ];
  const rows = entries.map((e) => [
    e.referenceCode,
    e.createdAt,
    e.organizationName,
    e.contactName,
    e.contactEmail,
    e.contactPhone,
    e.city,
    e.productCategory,
    e.quantity,
    e.unitPriceEstimate.toFixed(2),
    e.discountPercent,
    e.estimatedTotal.toFixed(2),
    e.quotedTotal !== undefined ? e.quotedTotal.toFixed(2) : '',
    e.status,
    e.sizeBreakdown,
    e.customizationNotes,
  ]);
  return buildCsvDocument(headers, rows);
}

// ---------- Bulk Product CSV Import Helpers ----------

export const MAX_IMPORT_ROWS = 200;

const VALID_CATEGORIES: Record<ProductCategory, string> = {
  'running-shoes': 'Running Shoes',
  'basketball-shoes': 'Basketball Shoes',
  'lifestyle-sneakers': 'Lifestyle Sneakers',
  sportswear: 'Sportswear',
  'training-clothes': 'Training Clothes',
  accessories: 'Accessories',
};

const VALID_SPORTS: Record<SportSlug, string> = {
  football: 'Football',
  basketball: 'Basketball',
  running: 'Running',
  'gym-training': 'Gym & Training',
  tennis: 'Tennis',
  outdoor: 'Outdoor',
};

const VALID_GENDERS: Gender[] = ['men', 'women', 'kids', 'unisex'];

export function parseCsvMatrix(raw: string): string[][] {
  const clean = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

export function buildProductImportTemplateCsv(): string {
  const headers = [
    'sku',
    'name',
    'category',
    'sport',
    'gender',
    'price',
    'original_price',
    'stock',
    'sizes',
    'description',
    'featured',
    'new_arrival',
  ];
  const sampleRows = [
    [
      'SP-RUN-501',
      'Abyssinia Tempo Carbon',
      'running-shoes',
      'running',
      'unisex',
      '145',
      '175',
      '32',
      'US 7|US 8|US 9|US 10|US 11',
      'Lightweight marathon trainer engineered for high-altitude tempo runs.',
      'true',
      'true',
    ],
    [
      'SP-FTB-209',
      'Addis Club Training Jersey',
      'training-clothes',
      'football',
      'men',
      '42',
      '',
      '60',
      'S|M|L|XL',
      'Moisture-wicking club jersey built for daily pitch sessions.',
      'false',
      'true',
    ],
  ];
  return buildCsvDocument(headers, sampleRows);
}

export interface ProductCsvImportRow {
  rowNumber: number;
  action: 'create' | 'update' | 'error';
  matchId?: string;
  error?: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  category: ProductCategory;
  payload?: Omit<Product, 'id' | 'createdAt' | 'rating' | 'reviewCount'>;
}

function parseBool(raw: string | undefined): boolean {
  const clean = (raw ?? '').trim().toLowerCase();
  return clean === 'true' || clean === '1' || clean === 'yes';
}

function parseSizes(raw: string | undefined): string[] {
  const value = (raw ?? '').trim();
  if (!value) return ['US 8', 'US 9', 'US 10'];
  return value
    .split(/[|;,]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 16);
}

export function parseProductImportCsv(
  rawCsv: string,
  existingProducts: Product[],
  fallbackImageUrl: string
): { ok: true; rows: ProductCsvImportRow[] } | { ok: false; error: string } {
  const matrix = parseCsvMatrix(rawCsv);
  if (matrix.length < 2) {
    return { ok: false, error: 'CSV must include a header row and at least one product row.' };
  }

  const headers = matrix[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, '_'));
  const idx = (name: string) => headers.indexOf(name);
  if (idx('name') === -1 || idx('price') === -1) {
    return { ok: false, error: 'CSV header must include at least "name" and "price" columns.' };
  }

  const dataRows = matrix.slice(1);
  if (dataRows.length > MAX_IMPORT_ROWS) {
    return {
      ok: false,
      error: `Please import at most ${MAX_IMPORT_ROWS} products per CSV upload.`,
    };
  }

  const existingBySku = new Map<string, Product>();
  const existingByName = new Map<string, Product>();
  for (const prod of existingProducts) {
    existingBySku.set(prod.sku.trim().toLowerCase(), prod);
    existingByName.set(prod.name.trim().toLowerCase(), prod);
  }

  const get = (row: string[], col: string): string => {
    const i = idx(col);
    return i >= 0 && i < row.length ? row[i].trim() : '';
  };

  const rows: ProductCsvImportRow[] = dataRows.map((row, index) => {
    const rowNumber = index + 2;
    const rawName = get(row, 'name');
    const rawSku = get(row, 'sku');
    const rawPrice = Number(get(row, 'price'));
    const rawOrigStr = get(row, 'original_price');
    const rawOrig = rawOrigStr ? Number(rawOrigStr) : undefined;
    const rawCostStr = get(row, 'cost_price');
    const rawCost = rawCostStr ? Number(rawCostStr) : undefined;
    const rawStockStr = get(row, 'stock');
    const rawStock = rawStockStr === '' ? 10 : Number(rawStockStr);
    const rawCategory = (get(row, 'category') || 'running-shoes').toLowerCase() as ProductCategory;
    const rawSport = (get(row, 'sport') || 'running').toLowerCase() as SportSlug;
    const rawGender = (get(row, 'gender') || 'unisex').toLowerCase() as Gender;
    const rawImage = get(row, 'image_url') || get(row, 'image');

    const fail = (error: string): ProductCsvImportRow => ({
      rowNumber,
      action: 'error',
      error,
      sku: rawSku || '—',
      name: rawName || '—',
      price: Number.isFinite(rawPrice) ? rawPrice : 0,
      stock: Number.isFinite(rawStock) ? rawStock : 0,
      category: rawCategory in VALID_CATEGORIES ? rawCategory : 'running-shoes',
    });

    if (rawName.length < 2) return fail('Missing or too short product name.');
    if (!Number.isFinite(rawPrice) || rawPrice <= 0 || rawPrice > 100000) {
      return fail('Price must be between 0.01 and 100,000.');
    }
    if (rawOrig !== undefined && (!Number.isFinite(rawOrig) || rawOrig < 0 || rawOrig > 100000)) {
      return fail('Original price is invalid.');
    }
    if (rawCost !== undefined && (!Number.isFinite(rawCost) || rawCost < 0 || rawCost > 100000)) {
      return fail('Cost price is invalid.');
    }
    if (!Number.isFinite(rawStock) || rawStock < 0 || rawStock > 100000) {
      return fail('Stock must be between 0 and 100,000.');
    }
    if (!(rawCategory in VALID_CATEGORIES)) {
      return fail(`Unknown category "${rawCategory}".`);
    }
    if (!(rawSport in VALID_SPORTS)) {
      return fail(`Unknown sport "${rawSport}".`);
    }
    if (!VALID_GENDERS.includes(rawGender)) {
      return fail(`Unknown gender "${rawGender}".`);
    }

    let safeImage = fallbackImageUrl;
    if (rawImage) {
      const checked = sanitizeImageUrl(rawImage);
      if (!checked) return fail('Invalid image URL (must be http/https or local path).');
      safeImage = checked;
    }

    const match =
      (rawSku ? existingBySku.get(rawSku.toLowerCase()) : undefined) ??
      existingByName.get(rawName.toLowerCase());

    const sku = rawSku || match?.sku || `SP-${Math.floor(1000 + Math.random() * 9000)}`;
    const price = Math.round(rawPrice * 100) / 100;
    const originalPrice =
      rawOrig && rawOrig > price ? Math.round(rawOrig * 100) / 100 : undefined;
    const discountPercent = originalPrice
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : undefined;
    const description =
      get(row, 'description') ||
      `${rawName} engineered for breathable comfort and everyday athletic performance.`;
    const slug = `${rawName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${sku.toLowerCase().replace(/[^a-z0-9]/g, '').slice(-4)}`;

    return {
      rowNumber,
      action: match ? 'update' : 'create',
      matchId: match?.id,
      sku,
      name: rawName,
      price,
      stock: Math.floor(rawStock),
      category: rawCategory,
      payload: {
        slug: match?.slug ?? slug,
        sku,
        name: rawName,
        subtitle: get(row, 'subtitle') || match?.subtitle || 'Seasonal athletic release',
        description,
        price,
        originalPrice,
        costPrice:
          rawCost !== undefined ? Math.round(rawCost * 100) / 100 : match?.costPrice,
        discountPercent,
        category: rawCategory,
        categoryLabel: VALID_CATEGORIES[rawCategory],
        sport: rawSport,
        sportLabel: VALID_SPORTS[rawSport],
        gender: rawGender,
        sizes: parseSizes(get(row, 'sizes')),
        colors: match?.colors ?? [{ name: 'Core Black', hex: '#111111' }],
        images: rawImage ? [safeImage] : match?.images ?? [fallbackImageUrl],
        stock: Math.floor(rawStock),
        isFeatured: get(row, 'featured') ? parseBool(get(row, 'featured')) : match?.isFeatured ?? false,
        isNew: get(row, 'new_arrival') ? parseBool(get(row, 'new_arrival')) : match?.isNew ?? true,
        isTrending: match?.isTrending ?? false,
        specs: match?.specs ?? ['Engineered performance build'],
      },
    };
  });

  return { ok: true, rows };
}
