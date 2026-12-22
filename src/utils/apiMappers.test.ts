import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatCouponDescription,
  isNumericApiId,
  mapApiCoupon,
  mapApiReviewRecord,
  mapApiWishlistProductIds,
} from './apiMappers';

test('isNumericApiId matches only integer backend IDs', () => {
  assert.equal(isNumericApiId('42'), true);
  assert.equal(isNumericApiId(' 7 '), true);
  assert.equal(isNumericApiId('prod-13'), false);
  assert.equal(isNumericApiId('rev-5'), false);
  assert.equal(isNumericApiId(''), false);
});

test('mapApiCoupon maps percent, fixed, and shipping coupons accurately', () => {
  const percent = mapApiCoupon({
    id: 1,
    code: ' sportify10 ',
    discount_type: 'percent',
    value: '10.00',
    min_subtotal: '50.00',
    active: true,
  });
  assert.deepEqual(percent, {
    code: 'SPORTIFY10',
    type: 'percent',
    value: 10,
    minSubtotal: 50,
    description: '10% off orders over $50',
    active: true,
  });

  const pausedShip = mapApiCoupon({
    id: 2,
    code: 'FREESHIP',
    discount_type: 'shipping',
    value: 0,
    min_subtotal: 0,
    active: false,
  });
  assert.equal(pausedShip.active, false);
  assert.equal(pausedShip.description, 'Free standard shipping on any order');

  assert.equal(formatCouponDescription('fixed', 25, 100), '$25 off orders over $100');
});

test('mapApiReviewRecord preserves moderation status and defaults missing status to approved', () => {
  const hidden = mapApiReviewRecord({
    id: 9,
    product: 13,
    author_name: 'Samuel',
    rating: 5,
    title: 'Great trail shoe',
    comment: 'Grips wet rock easily.',
    verified_purchase: true,
    status: 'hidden',
    created_at: '2026-12-20T14:30:00Z',
  });
  assert.equal(hidden.id, '9');
  assert.equal(hidden.productId, '13');
  assert.equal(hidden.status, 'hidden');
  assert.equal(hidden.verified, true);
  assert.equal(hidden.createdAt, '2026-12-20');

  const legacy = mapApiReviewRecord({
    id: 10,
    product: 14,
    author_name: '',
    rating: 4,
    title: 'Solid cleat',
    comment: 'Nice lockdown.',
    verified_purchase: false,
    created_at: '2026-12-21T08:00:00Z',
  });
  assert.equal(legacy.authorName, 'Verified Athlete');
  assert.equal(legacy.status, 'approved');
});

test('mapApiWishlistProductIds deduplicates product IDs in order', () => {
  const ids = mapApiWishlistProductIds([
    { id: 1, product: 13 },
    { id: 2, product: 4 },
    { id: 3, product: 13 },
  ]);
  assert.deepEqual(ids, ['13', '4']);
});
