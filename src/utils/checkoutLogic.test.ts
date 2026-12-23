import assert from 'node:assert/strict';
import test from 'node:test';
import type { Coupon } from '../types/store';
import {
  computeClubTier,
  computePointsEarned,
  getDeliveryEstimate,
  getEligibleCoupons,
} from './checkoutLogic';

test('computeClubTier classifies Starter, Silver, Gold, and Apex Black thresholds', () => {
  const starter = computeClubTier(250);
  assert.equal(starter.currentTier, 'Starter');
  assert.equal(starter.nextTier, 'Silver');
  assert.equal(starter.pointsToNext, 750);
  assert.equal(starter.progressPct, 25);

  const silver = computeClubTier(1420);
  assert.equal(silver.currentTier, 'Silver');
  assert.equal(silver.nextTier, 'Gold');
  assert.equal(silver.pointsToNext, 1080);

  const gold = computeClubTier(3000);
  assert.equal(gold.currentTier, 'Gold');
  assert.equal(gold.nextTier, 'Apex Black');
  assert.equal(gold.progressPct, 20);

  const apex = computeClubTier(5200);
  assert.equal(apex.currentTier, 'Apex Black');
  assert.equal(apex.nextTier, null);
  assert.equal(apex.progressPct, 100);
  assert.equal(apex.pointsToNext, 0);
});

test('getDeliveryEstimate skips weekends accurately', () => {
  // Friday Dec 25, 2026
  const friday = new Date(2026, 11, 25);
  const nextDay = getDeliveryEstimate('next-day', friday);
  assert.equal(nextDay.rangeLabel, 'Dec 28');
  assert.equal(nextDay.windowText, '1 business day');

  const express = getDeliveryEstimate('express', friday);
  assert.equal(express.rangeLabel, 'Dec 29 – Dec 30');

  const standard = getDeliveryEstimate('standard', friday);
  assert.equal(standard.rangeLabel, 'Dec 31 – Jan 4');
});

test('getEligibleCoupons excludes paused codes and computes shortfall', () => {
  const coupons: Coupon[] = [
    { code: 'PAUSED', type: 'percent', value: 15, minSubtotal: 0, description: 'Paused', active: false },
    { code: 'BIG20', type: 'percent', value: 20, minSubtotal: 150, description: '20% off', active: true },
    { code: 'SAVE10', type: 'fixed', value: 10, minSubtotal: 50, description: '$10 off', active: true },
  ];

  const list = getEligibleCoupons(coupons, 110);
  assert.equal(list.length, 2);
  assert.equal(list[0].coupon.code, 'SAVE10');
  assert.equal(list[0].eligible, true);
  assert.equal(list[0].amountNeeded, 0);
  assert.equal(list[1].coupon.code, 'BIG20');
  assert.equal(list[1].eligible, false);
  assert.equal(list[1].amountNeeded, 40);
});

test('computePointsEarned floors positive totals and clamps negatives', () => {
  assert.equal(computePointsEarned(179.95), 179);
  assert.equal(computePointsEarned(0), 0);
  assert.equal(computePointsEarned(-10), 0);
});
