import assert from 'node:assert/strict';
import test from 'node:test';
import type { Order, Product, User } from '../types/store';
import {
  addStockAlertEntry,
  buildCsvDocument,
  buildCustomersCsv,
  buildInventoryCsv,
  buildOrdersCsv,
  buildSummaryReportCsv,
  convertInchesToCm,
  escapeCsvCell,
  recommendApparelSize,
  recommendFootwearSize,
  removeStockAlertEntry,
} from './adminReportsAndFit';

const SAMPLE_PRODUCT: Product = {
  id: 'prod-1',
  slug: 'sample-shoe',
  sku: 'SP-001',
  name: 'Runner "Pro"',
  subtitle: 'Fast shoe',
  description: 'Carbon runner',
  price: 150,
  originalPrice: 180,
  category: 'running-shoes',
  categoryLabel: 'Running Shoes',
  sport: 'running',
  sportLabel: 'Running',
  gender: 'unisex',
  sizes: ['US 8', 'US 9', 'US 10'],
  colors: [{ name: 'Black', hex: '#111111' }],
  images: ['/img.jpg'],
  stock: 5,
  rating: 4.8,
  reviewCount: 12,
  isNew: true,
  isTrending: true,
  isFeatured: true,
  createdAt: '2026-12-01',
  specs: ['Lightweight'],
};

const SAMPLE_ORDER: Order = {
  id: 'ORD-100',
  userId: 'u1',
  customerName: '=SUM(A1)',
  customerEmail: 'runner@example.com',
  shippingAddress: {
    fullName: 'Abebe',
    phone: '+251911000000',
    street: 'Bole Rd',
    city: 'Addis Ababa',
    state: 'AA',
    postalCode: '1000',
    country: 'Ethiopia',
  },
  deliveryMethod: 'standard',
  items: [
    {
      productId: 'prod-1',
      name: 'Runner "Pro"',
      price: 150,
      image: '/img.jpg',
      size: 'US 9',
      color: 'Black',
      quantity: 1,
    },
  ],
  subtotal: 150,
  discount: 15,
  shipping: 0,
  total: 135,
  couponCode: 'SPORTIFY10',
  paymentMethod: 'stripe_sandbox',
  paymentStatus: 'Verified',
  status: 'Processing',
  trackingNumber: 'TRK-100',
  createdAt: '2026-12-10',
  giftNote: 'Happy birthday, champ!',
};

const SAMPLE_USER: User = {
  id: 'u1',
  firstName: 'Abebe',
  lastName: 'Kebede',
  email: 'runner@example.com',
  role: 'customer',
  clubPoints: 135,
  memberSince: '2026-11-01',
  addresses: [],
};

test('escapeCsvCell escapes quotes, commas, and formula-injection prefixes', () => {
  assert.equal(escapeCsvCell('Hello, World'), '"Hello, World"');
  assert.equal(escapeCsvCell('Runner "Pro"'), '"Runner ""Pro"""');
  assert.equal(escapeCsvCell('=1+1'), "'=1+1");
  assert.equal(escapeCsvCell('+44123'), "'+44123");
});

test('buildCsvDocument adds UTF-8 BOM for Excel compatibility', () => {
  const csv = buildCsvDocument(['Name', 'City'], [['ሰሎሞን', 'አዲስ አበባ']]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('ሰሎሞን,አዲስ አበባ'));
});

test('buildOrdersCsv, buildCustomersCsv, buildInventoryCsv, and buildSummaryReportCsv include accurate data', () => {
  const ordersCsv = buildOrdersCsv([SAMPLE_ORDER]);
  assert.ok(ordersCsv.includes('ORD-100'));
  assert.ok(ordersCsv.includes("'=SUM(A1)"));
  assert.ok(ordersCsv.includes('"Happy birthday, champ!"'));

  const customersCsv = buildCustomersCsv([SAMPLE_USER], [SAMPLE_ORDER]);
  assert.ok(customersCsv.includes('Abebe Kebede'));
  assert.ok(customersCsv.includes('135.00'));

  const inventoryCsv = buildInventoryCsv([SAMPLE_PRODUCT]);
  assert.ok(inventoryCsv.includes('SP-001'));
  assert.ok(inventoryCsv.includes('750.00'));
  assert.ok(inventoryCsv.includes('Low Stock'));

  const summaryCsv = buildSummaryReportCsv([SAMPLE_PRODUCT], [SAMPLE_ORDER], [SAMPLE_USER]);
  assert.ok(summaryCsv.includes('Gross Revenue (USD),135.00'));
  assert.ok(summaryCsv.includes('Low Stock SKUs,1'));
});

test('recommendFootwearSize maps cm and inches to US/EU sizes and flags availability', () => {
  assert.equal(convertInchesToCm(10.6), 26.9);
  const hit = recommendFootwearSize(26.9, false, ['US 8', 'US 9', 'US 10']);
  assert.equal(hit.recommended, 'US 9');
  assert.equal(hit.matchedInProduct, true);
  assert.equal(hit.euEstimate, '42.5');

  const miss = recommendFootwearSize(29.8, false, ['US 8', 'US 9']);
  assert.equal(miss.recommended, 'US 12');
  assert.equal(miss.matchedInProduct, false);
});

test('recommendApparelSize respects fit preference and frame measurements', () => {
  const regular = recommendApparelSize(175, 72, 'regular', ['XS', 'S', 'M', 'L', 'XL']);
  const slim = recommendApparelSize(175, 72, 'slim', ['XS', 'S', 'M', 'L', 'XL']);
  const relaxed = recommendApparelSize(175, 72, 'relaxed', ['XS', 'S', 'M', 'L', 'XL']);
  assert.equal(regular.recommended, 'M');
  assert.equal(slim.recommended, 'S');
  assert.equal(relaxed.recommended, 'L');
});

test('addStockAlertEntry validates email, prevents duplicates, and removes cleanly', () => {
  const bad = addStockAlertEntry([], {
    productId: 'prod-1',
    productName: 'Runner Pro',
    productSku: 'SP-001',
    size: 'US 9',
    email: 'invalid-email',
  });
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, 'invalid_email');

  const ok = addStockAlertEntry([], {
    productId: 'prod-1',
    productName: 'Runner Pro',
    productSku: 'SP-001',
    size: 'US 9',
    email: ' User@Example.com ',
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.entries.length, 1);
  assert.equal(ok.entries[0].email, 'user@example.com');

  const dup = addStockAlertEntry(ok.entries, {
    productId: 'prod-1',
    productName: 'Runner Pro',
    productSku: 'SP-001',
    size: 'US 9',
    email: 'user@example.com',
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'duplicate');

  const removed = removeStockAlertEntry(ok.entries, ok.entries[0].id);
  assert.equal(removed.length, 0);
});
