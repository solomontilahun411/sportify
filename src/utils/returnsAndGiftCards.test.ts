import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGiftCardsCsv,
  buildReturnsCsv,
  calculateGiftCardRedemption,
  createGiftCard,
  createReturnRequest,
  generateGiftCardCode,
  getGiftCardStatusLabel,
  isOrderEligibleForReturn,
  lookupGiftCard,
  redeemGiftCard,
  removeReturnRequest,
  SEED_GIFT_CARDS,
  toggleGiftCardActive,
  updateReturnRequestStatus,
} from './returnsAndGiftCards';

test('return request creation validates required fields and prevents duplicate open RMA', () => {
  assert.equal(isOrderEligibleForReturn({ status: 'Delivered' }), true);
  assert.equal(isOrderEligibleForReturn({ status: 'Cancelled' }), false);

  const missingSize = createReturnRequest([], {
    orderId: 'SP-10042',
    customerName: 'Sara Bekele',
    customerEmail: 'sara@example.com',
    productId: 'prod-1',
    productName: 'Velocity Carbon Pro',
    productImage: '/img.jpg',
    color: 'Black',
    originalSize: 'US 9',
    quantity: 1,
    unitPrice: 180,
    type: 'exchange',
    reason: 'Wrong size / fit issue',
  });
  assert.equal(missingSize.ok, false);
  assert.equal(missingSize.reason, 'missing_exchange_size');

  const first = createReturnRequest(
    [],
    {
      orderId: 'SP-10042',
      customerName: 'Sara Bekele',
      customerEmail: 'sara@example.com',
      productId: 'prod-1',
      productName: 'Velocity Carbon Pro',
      productImage: '/img.jpg',
      color: 'Black',
      originalSize: 'US 9',
      quantity: 1,
      unitPrice: 180,
      type: 'exchange',
      exchangeSize: 'US 10',
      reason: 'Wrong size / fit issue',
      note: 'Need a bit more toe room',
    },
    '2026-12-25T10:00:00.000Z'
  );
  assert.equal(first.ok, true);
  assert.ok(first.added?.id.startsWith('RMA-'));
  assert.equal(first.added?.status, 'Requested');

  const dup = createReturnRequest(first.requests, {
    orderId: 'SP-10042',
    customerName: 'Sara Bekele',
    customerEmail: 'sara@example.com',
    productId: 'prod-1',
    productName: 'Velocity Carbon Pro',
    productImage: '/img.jpg',
    color: 'Black',
    originalSize: 'US 9',
    quantity: 1,
    unitPrice: 180,
    type: 'return',
    reason: 'Changed my mind',
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'duplicate_open');
});

test('return request status updates and CSV export include safe escaping and BOM', () => {
  const created = createReturnRequest(
    [],
    {
      orderId: 'SP-10099',
      customerName: '=CMD()',
      customerEmail: 'dan@example.com',
      productId: 'prod-2',
      productName: 'Apex Retro Low',
      productImage: '/img.jpg',
      color: 'White',
      originalSize: 'US 10',
      quantity: 2,
      unitPrice: 110,
      type: 'return',
      reason: 'Changed my mind',
    },
    '2026-12-25T12:00:00.000Z'
  );
  assert.equal(created.ok, true);
  const id = created.added!.id;

  const approved = updateReturnRequestStatus(created.requests, id, 'Approved', '2026-12-26T00:00:00.000Z');
  assert.equal(approved[0].status, 'Approved');
  assert.equal(approved[0].updatedAt, '2026-12-26');

  const csv = buildReturnsCsv(approved);
  assert.ok(csv.startsWith('\uFEFFRMA ID,'));
  assert.ok(csv.includes("'=CMD()"));
  assert.ok(csv.includes('220.00'));

  const deleted = removeReturnRequest(approved, id);
  assert.equal(deleted.length, 0);
});

test('gift card code generation and creation enforce valid amount and email', () => {
  const code = generateGiftCardCode(['SPT-GIFT-2026-SAVE']);
  assert.match(code, /^SPT-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);

  const badAmount = createGiftCard(SEED_GIFT_CARDS, {
    amount: 5,
    recipientName: 'Abebe',
    recipientEmail: 'abebe@example.com',
    senderName: 'Mina',
  });
  assert.equal(badAmount.ok, false);
  assert.equal(badAmount.reason, 'invalid_amount');

  const badEmail = createGiftCard(SEED_GIFT_CARDS, {
    amount: 50,
    recipientName: 'Abebe',
    recipientEmail: 'not-an-email',
    senderName: 'Mina',
  });
  assert.equal(badEmail.ok, false);
  assert.equal(badEmail.reason, 'invalid_email');

  const created = createGiftCard(
    SEED_GIFT_CARDS,
    {
      amount: 100,
      recipientName: 'Abebe Kebede',
      recipientEmail: 'Abebe@Example.com',
      senderName: 'Mina',
      message: 'Happy birthday!',
    },
    '2026-12-25T10:00:00.000Z'
  );
  assert.equal(created.ok, true);
  assert.equal(created.added?.balance, 100);
  assert.equal(created.added?.recipientEmail, 'abebe@example.com');
  assert.equal(created.cards.length, 2);
});

test('gift card lookup, partial redemption, depletion, disable, and CSV work end to end', () => {
  const found = lookupGiftCard(SEED_GIFT_CARDS, ' spt-gift-2026-save ');
  assert.ok(found);
  assert.equal(found!.balance, 50);

  const partialCalc = calculateGiftCardRedemption(SEED_GIFT_CARDS, 'SPT-GIFT-2026-SAVE', 120);
  assert.equal(partialCalc.ok, true);
  assert.equal(partialCalc.amountToApply, 50);
  assert.equal(partialCalc.remainingAfter, 0);

  const smallerOrder = calculateGiftCardRedemption(SEED_GIFT_CARDS, 'SPT-GIFT-2026-SAVE', 32.5);
  assert.equal(smallerOrder.ok, true);
  assert.equal(smallerOrder.amountToApply, 32.5);
  assert.equal(smallerOrder.remainingAfter, 17.5);

  const afterFirst = redeemGiftCard(
    SEED_GIFT_CARDS,
    'SPT-GIFT-2026-SAVE',
    32.5,
    'SP-10101',
    '2026-12-25T10:00:00.000Z'
  );
  assert.equal(afterFirst.ok, true);
  assert.equal(afterFirst.appliedAmount, 32.5);
  assert.equal(getGiftCardStatusLabel(afterFirst.cards[0]), 'Partially Used');

  const afterSecond = redeemGiftCard(
    afterFirst.cards,
    'SPT-GIFT-2026-SAVE',
    40,
    'SP-10102',
    '2026-12-25T11:00:00.000Z'
  );
  assert.equal(afterSecond.appliedAmount, 17.5);
  assert.equal(afterSecond.cards[0].balance, 0);
  assert.equal(getGiftCardStatusLabel(afterSecond.cards[0]), 'Depleted');
  assert.equal(afterSecond.cards[0].redemptions.length, 2);

  const disabled = toggleGiftCardActive(SEED_GIFT_CARDS, SEED_GIFT_CARDS[0].id);
  const blocked = calculateGiftCardRedemption(disabled, 'SPT-GIFT-2026-SAVE', 40);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, 'disabled');
  assert.equal(getGiftCardStatusLabel(disabled[0]), 'Disabled');

  const csv = buildGiftCardsCsv(afterSecond.cards);
  assert.ok(csv.startsWith('\uFEFFCode,'));
  assert.ok(csv.includes('SPT-GIFT-2026-SAVE'));
  assert.ok(csv.includes('Depleted'));
});
