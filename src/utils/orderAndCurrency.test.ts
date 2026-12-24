import assert from 'node:assert/strict';
import test from 'node:test';
import {
  convertPrice,
  formatPrice,
  getOrderTrackingState,
  isCurrencyCode,
  MAX_GIFT_NOTE_LENGTH,
  sanitizeGiftNote,
} from './orderAndCurrency.ts';

test('isCurrencyCode validates supported currency codes only', () => {
  assert.equal(isCurrencyCode('USD'), true);
  assert.equal(isCurrencyCode('EUR'), true);
  assert.equal(isCurrencyCode('ETB'), true);
  assert.equal(isCurrencyCode('GBP'), false);
});

test('convertPrice and formatPrice format USD, EUR, and ETB accurately', () => {
  assert.equal(convertPrice(100, 'USD'), 100);
  assert.equal(convertPrice(100, 'EUR'), 92);
  assert.equal(convertPrice(100, 'ETB'), 12800);
  assert.equal(formatPrice(148, 'USD', { compact: true }), '$148');
  assert.equal(formatPrice(148.5, 'USD'), '$148.50');
  assert.equal(formatPrice(100, 'EUR', { compact: true }), '€92');
  assert.equal(formatPrice(100, 'ETB'), 'Br 12,800');
});

test('sanitizeGiftNote trims whitespace and enforces max length', () => {
  assert.equal(sanitizeGiftNote('  Happy   Birthday!  '), 'Happy Birthday!');
  const long = 'a'.repeat(MAX_GIFT_NOTE_LENGTH + 45);
  assert.equal(sanitizeGiftNote(long).length, MAX_GIFT_NOTE_LENGTH);
});

test('getOrderTrackingState computes step states, progress percent, and cancelled state', () => {
  const shipped = getOrderTrackingState({ status: 'Shipped', deliveryMethod: 'express' });
  assert.equal(shipped.isCancelled, false);
  assert.equal(shipped.activeIndex, 2);
  assert.equal(shipped.progressPercent, 67);
  assert.deepEqual(
    shipped.steps.map((s) => s.state),
    ['completed', 'completed', 'current', 'upcoming']
  );

  const delivered = getOrderTrackingState({ status: 'Delivered', deliveryMethod: 'standard' });
  assert.equal(delivered.progressPercent, 100);
  assert.equal(delivered.steps[3].state, 'current');

  const cancelled = getOrderTrackingState({ status: 'Cancelled', deliveryMethod: 'standard' });
  assert.equal(cancelled.isCancelled, true);
  assert.equal(cancelled.progressPercent, 0);
});
