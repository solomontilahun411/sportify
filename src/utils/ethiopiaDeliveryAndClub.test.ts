import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateClubPointsDiscount,
  calculateZoneShippingFee,
  createSupportMessage,
  ETHIOPIA_DELIVERY_ZONES,
  getMaxRedeemablePoints,
} from './ethiopiaDeliveryAndClub';

test('Ethiopia delivery zones include free store pickup and regional rates', () => {
  assert.equal(ETHIOPIA_DELIVERY_ZONES.length >= 5, true);
  assert.equal(calculateZoneShippingFee('store_pickup_bole', 25), 0);
  assert.equal(calculateZoneShippingFee('addis_central', 60), 3);
  assert.equal(calculateZoneShippingFee('addis_central', 110), 0);
  assert.equal(calculateZoneShippingFee('addis_outer', 50), 4);
  assert.equal(calculateZoneShippingFee('regional_adama', 50), 6);
  assert.equal(calculateZoneShippingFee('regional_major', 200), 9);
  assert.equal(calculateZoneShippingFee('international', 200), 15);
});

test('Sportify Club points redemption enforces 100-pt steps, balance, and 50% cap', () => {
  assert.equal(getMaxRedeemablePoints(1420, 100), 1000);
  assert.equal(getMaxRedeemablePoints(350, 100), 300);

  assert.equal(calculateClubPointsDiscount(500, 100, 150).ok, false);
  assert.equal(calculateClubPointsDiscount(500, 100, 600).ok, false);
  assert.equal(calculateClubPointsDiscount(500, 20, 300).ok, false);

  const valid = calculateClubPointsDiscount(1420, 100, 400);
  assert.deepEqual(valid, { ok: true, pointsToRedeem: 400, discountUsd: 20 });
});

test('createSupportMessage validates email, name, and message length', () => {
  assert.equal(
    createSupportMessage([], { name: 'A', email: 'bad', topic: 'Order', message: 'hi' }).ok,
    false
  );
  const ok = createSupportMessage([], {
    name: 'Abebe Bikila',
    email: 'abebe@example.com',
    topic: 'Order Support',
    orderNumber: 'SP-10042',
    message: 'Do you deliver to Bole Medhanialem?',
  });
  assert.equal(ok.ok, true);
  if (!ok.ok) return;
  assert.equal(ok.added.status, 'open');
  assert.equal(ok.added.email, 'abebe@example.com');
});
