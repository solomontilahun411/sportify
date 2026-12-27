import assert from 'node:assert/strict';
import test from 'node:test';
import type { Order, Product } from '../types/store';
import {
  applyPaymentVerificationLocally,
  canAdminVerifyPayment,
  canCustomerCancelOrder,
  cancelOrderLocally,
  getOrderDeliverySummary,
} from './orderActions';

function makeProduct(id: string, stock: number): Product {
  return {
    id,
    sku: `SKU-${id}`,
    slug: `prod-${id}`,
    name: `Product ${id}`,
    subtitle: '',
    description: '',
    category: 'running-shoes',
    categoryLabel: 'Running Shoes',
    sport: 'running',
    sportLabel: 'Running',
    gender: 'unisex',
    price: 100,
    stock,
    rating: 4.5,
    reviewCount: 2,
    images: [],
    sizes: ['42'],
    colors: [{ name: 'Black', hex: '#111111' }],
    specs: [],
    isNew: false,
    isFeatured: false,
    isTrending: false,
    createdAt: '2026-01-01',
  };
}

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'SP-20001',
    customerEmail: 'buyer@example.com',
    customerName: 'Abebe Kebede',
    shippingAddress: {
      fullName: 'Abebe Kebede',
      street: 'Bole Road',
      city: 'Addis Ababa',
      state: 'Addis Ababa',
      postalCode: '1000',
      country: 'Ethiopia',
      phone: '+251911000000',
    },
    deliveryMethod: 'standard',
    deliveryZone: 'store_pickup_bole',
    pickupLocation: 'SPORTIFY Flagship Store, Bole Medhanialem, Addis Ababa',
    paymentMethod: 'telebirr',
    paymentReference: 'TB99887766',
    paymentStatus: 'Awaiting Provider Verification',
    status: 'Pending Payment',
    items: [
      {
        productId: 'p1',
        name: 'Product p1',
        image: '',
        price: 100,
        size: '42',
        color: 'Black',
        quantity: 2,
      },
    ],
    subtotal: 200,
    discount: 0,
    shipping: 0,
    total: 180,
    pointsRedeemed: 400,
    pointsDiscount: 20,
    createdAt: '2026-12-27',
    trackingNumber: 'SPX-123456',
    ...overrides,
  };
}

test('canCustomerCancelOrder allows only Pending Payment and Processing', () => {
  assert.equal(canCustomerCancelOrder({ status: 'Pending Payment' }), true);
  assert.equal(canCustomerCancelOrder({ status: 'Processing' }), true);
  assert.equal(canCustomerCancelOrder({ status: 'Shipped' }), false);
  assert.equal(canCustomerCancelOrder({ status: 'Delivered' }), false);
  assert.equal(canCustomerCancelOrder({ status: 'Cancelled' }), false);
});

test('cancelOrderLocally restores stock once and blocks shipped or repeated cancel', () => {
  const orders = [makeOrder()];
  const products = [makeProduct('p1', 5)];

  const ok = cancelOrderLocally(orders, products, 'SP-20001');
  assert.equal(ok.ok, true);
  if (!ok.ok) return;
  assert.equal(ok.cancelled.status, 'Cancelled');
  assert.equal(ok.products[0].stock, 7);

  const repeat = cancelOrderLocally(ok.orders, ok.products, 'SP-20001');
  assert.equal(repeat.ok, false);
  if (repeat.ok) return;
  assert.equal(repeat.reason, 'not_cancellable');

  const shipped = cancelOrderLocally([makeOrder({ status: 'Shipped' })], products, 'SP-20001');
  assert.equal(shipped.ok, false);
});

test('applyPaymentVerificationLocally approves to Processing and rejects with restock', () => {
  const products = [makeProduct('p1', 3)];
  const pending = [makeOrder()];
  assert.equal(canAdminVerifyPayment(pending[0]), true);

  const approved = applyPaymentVerificationLocally(
    pending,
    products,
    'SP-20001',
    'approve',
    'Confirmed in Telebirr'
  );
  assert.equal(approved.ok, true);
  if (!approved.ok) return;
  assert.equal(approved.updated.paymentStatus, 'Verified');
  assert.equal(approved.updated.status, 'Processing');
  assert.equal(approved.restocked, false);
  assert.equal(approved.products[0].stock, 3);
  assert.equal(canAdminVerifyPayment(approved.updated), false);

  const rejected = applyPaymentVerificationLocally(
    pending,
    products,
    'SP-20001',
    'reject',
    'Ref not matched'
  );
  assert.equal(rejected.ok, true);
  if (!rejected.ok) return;
  assert.equal(rejected.updated.paymentStatus, 'Rejected');
  assert.equal(rejected.updated.status, 'Cancelled');
  assert.equal(rejected.restocked, true);
  assert.equal(rejected.products[0].stock, 5);

  const blocked = applyPaymentVerificationLocally(
    rejected.orders,
    rejected.products,
    'SP-20001',
    'approve'
  );
  assert.equal(blocked.ok, false);
});

test('getOrderDeliverySummary formats Ethiopia pickup zones and falls back cleanly', () => {
  const pickupEn = getOrderDeliverySummary(makeOrder(), 'en');
  assert.equal(pickupEn.isPickup, true);
  assert.match(pickupEn.label, /Bole Medhanialem/);
  assert.match(pickupEn.pickupAddress ?? '', /SPORTIFY Flagship Store/);

  const pickupAm = getOrderDeliverySummary(makeOrder(), 'am');
  assert.match(pickupAm.label, /ቦሌ መድኃኔዓለም/);

  const fallback = getOrderDeliverySummary(
    makeOrder({ deliveryZone: undefined, pickupLocation: undefined, deliveryMethod: 'express' }),
    'en'
  );
  assert.equal(fallback.isPickup, false);
  assert.match(fallback.label, /Express Air/);
});
