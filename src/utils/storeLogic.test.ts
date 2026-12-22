import test from 'node:test';
import assert from 'node:assert/strict';
import type { Coupon, Product, Review } from '../types/store';
import {
  adjustStockQuantity,
  calculateCouponDiscount,
  classifyInventoryStatus,
  computeProductRating,
  getSizeGuideTabForProduct,
  mergeSeedProducts,
  validateCoupon,
} from './storeLogic';

const sampleCoupons: Coupon[] = [
  { code: 'SPORTIFY10', type: 'percent', value: 10, minSubtotal: 50, description: '10% off', active: true },
  { code: 'FLAT25', type: 'fixed', value: 25, minSubtotal: 60, description: '$25 off', active: true },
  { code: 'PAUSED', type: 'percent', value: 30, minSubtotal: 0, description: '30% off', active: false },
  { code: 'FREESHIP', type: 'shipping', value: 0, minSubtotal: 0, description: 'Free ship', active: true },
];

test('validateCoupon handles active, paused, minimum subtotal, and case normalization', () => {
  const ok = validateCoupon(sampleCoupons, '  sportify10 ', 100);
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.coupon.code, 'SPORTIFY10');

  const belowMin = validateCoupon(sampleCoupons, 'SPORTIFY10', 30);
  assert.equal(belowMin.ok, false);

  const paused = validateCoupon(sampleCoupons, 'PAUSED', 200);
  assert.equal(paused.ok, false);

  const unknown = validateCoupon(sampleCoupons, 'NOPE', 200);
  assert.equal(unknown.ok, false);
});

test('calculateCouponDiscount handles percent, fixed clamping, shipping, and paused', () => {
  assert.equal(calculateCouponDiscount(sampleCoupons[0], 125), 13);
  assert.equal(calculateCouponDiscount(sampleCoupons[1], 100), 25);
  assert.equal(calculateCouponDiscount({ ...sampleCoupons[1], minSubtotal: 0 }, 15), 15);
  assert.equal(calculateCouponDiscount(sampleCoupons[2], 100), 0);
  assert.equal(calculateCouponDiscount(sampleCoupons[3], 100), 0);
});

test('inventory helpers clamp at zero and classify status thresholds', () => {
  assert.equal(adjustStockQuantity(5, 10), 15);
  assert.equal(adjustStockQuantity(3, -10), 0);
  assert.equal(classifyInventoryStatus(0), 'Out of Stock');
  assert.equal(classifyInventoryStatus(7), 'Low Stock');
  assert.equal(classifyInventoryStatus(10), 'Low Stock');
  assert.equal(classifyInventoryStatus(11), 'In Stock');
});

test('computeProductRating excludes hidden reviews and falls back cleanly', () => {
  const reviews: Review[] = [
    { id: '1', productId: 'p1', authorName: 'A', rating: 5, title: 't', comment: 'c', verified: true, status: 'approved', createdAt: '2026-12-01' },
    { id: '2', productId: 'p1', authorName: 'B', rating: 4, title: 't', comment: 'c', verified: true, status: 'approved', createdAt: '2026-12-02' },
    { id: '3', productId: 'p1', authorName: 'C', rating: 1, title: 't', comment: 'c', verified: false, status: 'hidden', createdAt: '2026-12-03' },
  ];
  assert.deepEqual(computeProductRating(reviews, 'p1', 4.0, 1), { rating: 4.5, reviewCount: 2 });
  assert.deepEqual(computeProductRating(reviews, 'missing', 4.8, 12), { rating: 4.8, reviewCount: 12 });
});

test('mergeSeedProducts appends only missing ids without overwriting edits', () => {
  const existing = [{ id: 'p1', name: 'Edited' } as Product];
  const seed = [
    { id: 'p1', name: 'Original' } as Product,
    { id: 'p2', name: 'New Drop' } as Product,
  ];
  const merged = mergeSeedProducts(existing, seed);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].name, 'Edited');
  assert.equal(merged[1].name, 'New Drop');
});

test('getSizeGuideTabForProduct selects right measurement tab', () => {
  assert.equal(getSizeGuideTabForProduct('running-shoes', 'men'), 'footwear');
  assert.equal(getSizeGuideTabForProduct('sportswear', 'women'), 'apparel');
  assert.equal(getSizeGuideTabForProduct('running-shoes', 'kids'), 'kids');
});
