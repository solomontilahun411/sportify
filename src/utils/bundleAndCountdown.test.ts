import assert from 'node:assert/strict';
import test from 'node:test';
import type { Product } from '../types/store';
import {
  BUNDLE_DISCOUNT_PERCENT,
  computeBundleSummary,
  computeCountdown,
  getOrCreateDropTargetMs,
  getProductsForBundleSlot,
  padCountdownUnit,
} from './bundleAndCountdown';

function makeProduct(overrides: Partial<Product>): Product {
  return {
    id: 'p1',
    slug: 'p1',
    sku: 'SP-1',
    name: 'Test Shoe',
    subtitle: 'Sub',
    description: 'Desc',
    price: 100,
    category: 'running-shoes',
    categoryLabel: 'Running Shoes',
    gender: 'men',
    sport: 'running',
    sportLabel: 'Running',
    colors: [{ name: 'Black', hex: '#111111' }],
    sizes: ['US 9'],
    stock: 10,
    rating: 4.5,
    reviewCount: 4,
    images: ['/img.jpg'],
    specs: [],
    createdAt: '2026-01-01',
    ...overrides,
  };
}

test('computeCountdown breaks remaining milliseconds into days, hours, minutes, seconds and expires cleanly', () => {
  const now = 1_700_000_000_000;
  const delta = (1 * 86400 + 5 * 3600 + 12 * 60 + 9) * 1000;
  const parts = computeCountdown(now + delta, now);
  assert.equal(parts.expired, false);
  assert.equal(parts.days, 1);
  assert.equal(parts.hours, 5);
  assert.equal(parts.minutes, 12);
  assert.equal(parts.seconds, 9);
  assert.equal(padCountdownUnit(parts.days), '01');
  assert.equal(padCountdownUnit(parts.seconds), '09');

  const expired = computeCountdown(now - 5000, now);
  assert.equal(expired.expired, true);
  assert.equal(expired.totalMs, 0);
  assert.equal(expired.hours, 0);
});

test('getOrCreateDropTargetMs reuses valid future timestamp and regenerates expired timestamp', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  const now = 1_000_000;
  const created = getOrCreateDropTargetMs(mockStorage, now, 'drop_key', 120_000);
  assert.equal(created, now + 120_000);

  const reused = getOrCreateDropTargetMs(mockStorage, now + 10_000, 'drop_key', 120_000);
  assert.equal(reused, created);

  const refreshed = getOrCreateDropTargetMs(mockStorage, created + 5_000, 'drop_key', 120_000);
  assert.equal(refreshed, created + 5_000 + 120_000);
});

test('getProductsForBundleSlot filters in-stock items by slot category and respects limit', () => {
  const products = [
    makeProduct({ id: 'shoe-1', category: 'running-shoes', stock: 5 }),
    makeProduct({ id: 'shoe-out', category: 'basketball-shoes', stock: 0 }),
    makeProduct({ id: 'hoodie-1', category: 'sportswear', stock: 8 }),
    makeProduct({ id: 'bag-1', category: 'accessories', stock: 3 }),
  ];

  const footwear = getProductsForBundleSlot(products, 'footwear');
  assert.deepEqual(
    footwear.map((p) => p.id),
    ['shoe-1']
  );

  const apparel = getProductsForBundleSlot(products, 'apparel');
  assert.deepEqual(
    apparel.map((p) => p.id),
    ['hoodie-1']
  );

  const gear = getProductsForBundleSlot(products, 'gear');
  assert.deepEqual(
    gear.map((p) => p.id),
    ['bag-1']
  );
});

test('computeBundleSummary unlocks 15% discount starting at 2 items', () => {
  const empty = computeBundleSummary([]);
  assert.equal(empty.unlocked, false);
  assert.equal(empty.itemsNeeded, 2);
  assert.equal(empty.discountAmount, 0);

  const one = computeBundleSummary([{ price: 120 }]);
  assert.equal(one.unlocked, false);
  assert.equal(one.itemsNeeded, 1);
  assert.equal(one.total, 120);

  const two = computeBundleSummary([{ price: 120 }, { price: 80 }]);
  assert.equal(two.unlocked, true);
  assert.equal(two.discountPercent, BUNDLE_DISCOUNT_PERCENT);
  assert.equal(two.discountAmount, 30);
  assert.equal(two.total, 170);
  assert.equal(two.itemsNeeded, 0);

  const three = computeBundleSummary([{ price: 148 }, { price: 92 }, { price: 84 }]);
  assert.equal(three.unlocked, true);
  assert.equal(three.subtotal, 324);
  assert.equal(three.discountAmount, 49);
  assert.equal(three.total, 275);
});
