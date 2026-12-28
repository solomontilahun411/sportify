import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSubscribersCsv,
  DEFAULT_STORE_SETTINGS,
  sanitizeStoreSettings,
  upsertSubscriber,
  validateStoreSettingsPatch,
} from './storeSettingsAndNewsletter';
import { convertPrice, formatPrice } from './orderAndCurrency';
import { calculateZoneShippingFee } from './ethiopiaDeliveryAndClub';

test('validateStoreSettingsPatch enforces numeric bounds and phone/account checks', () => {
  const badEtb = validateStoreSettingsPatch({ usdToEtbRate: 0 });
  assert.equal(badEtb.ok, false);

  const highEtb = validateStoreSettingsPatch({ usdToEtbRate: 9000 });
  assert.equal(highEtb.ok, false);

  const badEur = validateStoreSettingsPatch({ usdToEurRate: 0.01 });
  assert.equal(badEur.ok, false);

  const badThreshold = validateStoreSettingsPatch({ freeShippingThresholdUsd: -5 });
  assert.equal(badThreshold.ok, false);

  const badPhone = validateStoreSettingsPatch({ telebirrPhone: '123' });
  assert.equal(badPhone.ok, false);

  const valid = validateStoreSettingsPatch({
    ...DEFAULT_STORE_SETTINGS,
    usdToEtbRate: 140,
    usdToEurRate: 0.95,
    telebirrPhone: '+251 911 555 888',
    freeShippingThresholdUsd: 150,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.settings.usdToEtbRate, 140);
    assert.equal(valid.settings.usdToEurRate, 0.95);
    assert.equal(valid.settings.freeShippingThresholdUsd, 150);
  }
});

test('sanitizeStoreSettings falls back to safe defaults on corrupted values', () => {
  const clean = sanitizeStoreSettings({
    usdToEtbRate: Number.NaN,
    usdToEurRate: -2,
    telebirrName: '   ',
    freeShippingThresholdUsd: 99999,
  });
  assert.equal(clean.usdToEtbRate, DEFAULT_STORE_SETTINGS.usdToEtbRate);
  assert.equal(clean.usdToEurRate, DEFAULT_STORE_SETTINGS.usdToEurRate);
  assert.equal(clean.telebirrName, DEFAULT_STORE_SETTINGS.telebirrName);
  assert.equal(clean.freeShippingThresholdUsd, DEFAULT_STORE_SETTINGS.freeShippingThresholdUsd);
});

test('convertPrice and formatPrice respect live rate overrides', () => {
  assert.equal(convertPrice(100, 'ETB', 140), 14000);
  assert.equal(formatPrice(100, 'ETB', { rateOverride: 140 }), 'Br 14,000');
  assert.equal(convertPrice(100, 'EUR', 0.95), 95);
});

test('calculateZoneShippingFee honors free shipping threshold override for Addis zones', () => {
  assert.equal(calculateZoneShippingFee('addis_central', 110, 150), 3);
  assert.equal(calculateZoneShippingFee('addis_central', 150, 150), 0);
  assert.equal(calculateZoneShippingFee('store_pickup_bole', 20, 150), 0);
  assert.equal(calculateZoneShippingFee('regional_adama', 200, 150), 6);
});

test('upsertSubscriber normalizes email, deduplicates, and reactivates unsubscribed entries', () => {
  const first = upsertSubscriber([], '  Selam@Example.com  ', 'footer');
  assert.equal(first.ok, true);
  if (!first.ok) return;
  assert.equal(first.duplicate, false);
  assert.equal(first.added.email, 'selam@example.com');

  const dup = upsertSubscriber(first.entries, 'selam@example.com', 'footer');
  assert.equal(dup.ok, true);
  if (!dup.ok) return;
  assert.equal(dup.duplicate, true);
  assert.equal(dup.entries.length, 1);

  const inactive = first.entries.map((e) => ({ ...e, isActive: false }));
  const reactivated = upsertSubscriber(inactive, 'SELAM@example.com', 'footer');
  assert.equal(reactivated.ok, true);
  if (!reactivated.ok) return;
  assert.equal(reactivated.duplicate, false);
  assert.equal(reactivated.entries[0].isActive, true);

  const bad = upsertSubscriber([], 'not-an-email', 'footer');
  assert.equal(bad.ok, false);
});

test('buildSubscribersCsv prepends UTF-8 BOM and neutralizes spreadsheet formula injection', () => {
  const csv = buildSubscribersCsv([
    {
      id: 'sub-1',
      email: '=HYPERLINK("http://evil")@x.com',
      source: '+footer',
      isActive: true,
      createdAt: '2026-12-28',
    },
  ]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes(`"'=HYPERLINK(""http://evil"")@x.com"`));
  assert.ok(csv.includes(`'+footer`));
});
