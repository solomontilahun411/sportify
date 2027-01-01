import assert from 'node:assert/strict';
import test from 'node:test';
import type { Product } from '../types/store';
import {
  buildBulkInquiriesCsv,
  buildProductImportTemplateCsv,
  computeBulkQuote,
  createBulkInquiry,
  getBulkDiscountPercent,
  parseCsvMatrix,
  parseProductImportCsv,
} from './wholesaleAndBulkImport';

const EXISTING: Product[] = [
  {
    id: 'p1',
    slug: 'velocity-carbon-pro',
    sku: 'SP-RUN-100',
    name: 'Velocity Carbon Pro',
    subtitle: 'Race shoe',
    description: 'Fast carbon trainer',
    price: 180,
    category: 'running-shoes',
    categoryLabel: 'Running Shoes',
    sport: 'running',
    sportLabel: 'Running',
    gender: 'unisex',
    sizes: ['US 9', 'US 10'],
    colors: [{ name: 'Core Black', hex: '#111111' }],
    images: ['/img/shoe.jpg'],
    stock: 10,
    rating: 4.8,
    reviewCount: 12,
    specs: ['Carbon plate'],
    createdAt: '2026-01-01',
  },
];

test('bulk discount tiers and quote math compute accurate savings', () => {
  assert.equal(getBulkDiscountPercent(9), 0);
  assert.equal(getBulkDiscountPercent(10), 10);
  assert.equal(getBulkDiscountPercent(25), 15);
  assert.equal(getBulkDiscountPercent(50), 20);
  assert.equal(getBulkDiscountPercent(120), 25);

  const quote = computeBulkQuote(50, 60);
  assert.equal(quote.subtotalUsd, 3000);
  assert.equal(quote.discountPercent, 20);
  assert.equal(quote.savingsUsd, 600);
  assert.equal(quote.estimatedTotalUsd, 2400);
});

test('createBulkInquiry enforces minimum quantity and valid email', () => {
  const tooSmall = createBulkInquiry([], {
    organizationName: 'Bole Club',
    contactName: 'Dawit',
    contactEmail: 'dawit@example.com',
    quantity: 4,
    unitPriceEstimate: 50,
  });
  assert.equal(tooSmall.ok, false);

  const badEmail = createBulkInquiry([], {
    organizationName: 'Bole Club',
    contactName: 'Dawit',
    contactEmail: 'not-email',
    quantity: 20,
    unitPriceEstimate: 50,
  });
  assert.equal(badEmail.ok, false);

  const ok = createBulkInquiry([], {
    organizationName: 'Bole Runners Club',
    contactName: 'Dawit Bekele',
    contactEmail: 'Dawit@Example.com',
    quantity: 30,
    unitPriceEstimate: 40,
  });
  assert.equal(ok.ok, true);
  if (!ok.ok) return;
  assert.equal(ok.added.discountPercent, 15);
  assert.equal(ok.added.estimatedTotal, 1020);
  assert.equal(ok.added.contactEmail, 'dawit@example.com');
  assert.ok(ok.added.referenceCode.startsWith('BLK-'));
});

test('buildBulkInquiriesCsv neutralizes spreadsheet formula injection', () => {
  const ok = createBulkInquiry([], {
    organizationName: '=CMD|calc',
    contactName: 'Abebe',
    contactEmail: 'abebe@example.com',
    quantity: 10,
    unitPriceEstimate: 25,
  });
  assert.equal(ok.ok, true);
  if (!ok.ok) return;
  const csv = buildBulkInquiriesCsv([ok.added]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes(`'=CMD|calc`));
});

test('parseCsvMatrix handles quoted commas, escaped quotes, and BOM', () => {
  const rows = parseCsvMatrix('\uFEFFsku,name,desc\r\n"SP-1","Runner ""Pro""","Light, fast"\r\n');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[1], ['SP-1', 'Runner "Pro"', 'Light, fast']);
});

test('parseProductImportCsv classifies create, update, and invalid rows cleanly', () => {
  const csv = [
    'sku,name,category,sport,gender,price,stock,sizes',
    'SP-RUN-100,Velocity Carbon Pro,running-shoes,running,unisex,195,40,US 9|US 10|US 11',
    'SP-NEW-202,Entoto Trail Shell,sportswear,outdoor,women,88,22,S|M|L',
    'SP-BAD,Broken Item,unknown-cat,running,unisex,-5,10,M',
  ].join('\n');

  const res = parseProductImportCsv(csv, EXISTING, '/assets/default.jpg');
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.rows.length, 3);
  assert.equal(res.rows[0].action, 'update');
  assert.equal(res.rows[0].matchId, 'p1');
  assert.equal(res.rows[1].action, 'create');
  assert.equal(res.rows[1].payload?.categoryLabel, 'Sportswear');
  assert.equal(res.rows[2].action, 'error');
});

test('buildProductImportTemplateCsv parses back with all valid sample rows', () => {
  const template = buildProductImportTemplateCsv();
  const res = parseProductImportCsv(template, [], '/assets/default.jpg');
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.rows.length, 2);
  assert.ok(res.rows.every((r) => r.action === 'create'));
});
