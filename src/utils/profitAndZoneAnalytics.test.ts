import assert from 'node:assert/strict';
import test from 'node:test';
import type { Order, Product } from '../types/store';
import {
  buildProfitAndZoneCsv,
  clampDefaultCostPercent,
  computeDeliveryZoneRevenue,
  computeProfitAndMarginReport,
} from './profitAndZoneAnalytics';

const PRODUCTS: Product[] = [
  {
    id: 'p1',
    slug: 'velocity-carbon-pro',
    sku: 'SP-101',
    name: 'Velocity Carbon Pro',
    subtitle: 'Race shoe',
    description: 'Carbon plate',
    price: 200,
    costPrice: 90,
    category: 'running-shoes',
    categoryLabel: 'Running Shoes',
    sport: 'running',
    sportLabel: 'Running',
    gender: 'unisex',
    sizes: ['US 9'],
    colors: [{ name: 'Black', hex: '#111111' }],
    images: ['/img/1.jpg'],
    stock: 15,
    rating: 4.9,
    reviewCount: 5,
    specs: [],
    createdAt: '2026-01-01',
  },
  {
    id: 'p2',
    slug: 'addis-hoodie',
    sku: 'SP-202',
    name: 'Addis Hoodie',
    subtitle: 'Fleece',
    description: 'Warm hoodie',
    price: 100,
    category: 'sportswear',
    categoryLabel: 'Sportswear',
    sport: 'gym-training',
    sportLabel: 'Gym & Training',
    gender: 'unisex',
    sizes: ['M'],
    colors: [{ name: 'Slate', hex: '#333333' }],
    images: ['/img/2.jpg'],
    stock: 20,
    rating: 4.7,
    reviewCount: 3,
    specs: [],
    createdAt: '2026-01-01',
  },
];

const ORDERS: Order[] = [
  {
    id: 'SP-1001',
    customerName: 'Hanna',
    customerEmail: 'hanna@example.com',
    shippingAddress: {
      fullName: 'Hanna',
      street: 'Bole Rd',
      city: 'Addis Ababa',
      state: 'AA',
      postalCode: '1000',
      country: 'Ethiopia',
      phone: '+251911000111',
    },
    deliveryMethod: 'standard',
    deliveryZone: 'store_pickup_bole',
    paymentMethod: 'telebirr',
    paymentStatus: 'Verified',
    status: 'Delivered',
    items: [
      { productId: 'p1', name: 'Velocity Carbon Pro', image: '/img/1.jpg', price: 200, size: 'US 9', color: 'Black', quantity: 2 },
    ],
    subtotal: 400,
    discount: 20,
    shipping: 0,
    total: 380,
    trackingNumber: 'TRK-1',
    createdAt: '2026-12-01',
  },
  {
    id: 'SP-1002',
    customerName: 'Abel',
    customerEmail: 'abel@example.com',
    shippingAddress: {
      fullName: 'Abel',
      street: 'Main St',
      city: 'Hawassa',
      state: 'Sidama',
      postalCode: '1000',
      country: 'Ethiopia',
      phone: '+251911222333',
    },
    deliveryMethod: 'express',
    deliveryZone: 'regional_major',
    paymentMethod: 'cbe_birr',
    paymentStatus: 'Verified',
    status: 'Processing',
    items: [
      { productId: 'p2', name: 'Addis Hoodie', image: '/img/2.jpg', price: 100, size: 'M', color: 'Slate', quantity: 1 },
    ],
    subtotal: 100,
    discount: 0,
    shipping: 9,
    total: 109,
    trackingNumber: 'TRK-2',
    createdAt: '2026-12-02',
  },
  {
    id: 'SP-1003',
    customerName: 'Cancel User',
    customerEmail: 'c@example.com',
    shippingAddress: {
      fullName: 'Cancel',
      street: 'X',
      city: 'Adama',
      state: 'Oromia',
      postalCode: '1000',
      country: 'Ethiopia',
      phone: '+251900',
    },
    deliveryMethod: 'express',
    deliveryZone: 'regional_adama',
    paymentMethod: 'cod',
    paymentStatus: 'Rejected',
    status: 'Cancelled',
    items: [
      { productId: 'p2', name: 'Addis Hoodie', image: '/img/2.jpg', price: 100, size: 'M', color: 'Slate', quantity: 5 },
    ],
    subtotal: 500,
    discount: 0,
    shipping: 6,
    total: 506,
    trackingNumber: 'TRK-3',
    createdAt: '2026-12-03',
  },
];

test('computeProfitAndMarginReport mixes exact and estimated cost and excludes cancelled orders', () => {
  const report = computeProfitAndMarginReport(PRODUCTS, ORDERS, 55);
  assert.equal(report.exactCostProductsCount, 1);
  assert.equal(report.estimatedCostProductsCount, 1);
  assert.equal(report.totalRevenue, 480); // 380 + 100 merchandise net of discounts
  assert.equal(report.totalCost, 235); // (2 * 90 exact) + (1 * 55 estimated)
  assert.equal(report.netProfit, 245);
  assert.equal(report.productRows[0].isExactCost, true);
  assert.equal(report.productRows[0].netProfit, 220);
  assert.equal(report.productRows[1].isExactCost, false);
  assert.equal(report.productRows[1].netProfit, 45);
});

test('computeDeliveryZoneRevenue groups active orders by Ethiopia delivery zone', () => {
  const zones = computeDeliveryZoneRevenue(ORDERS);
  assert.equal(zones.length, 2); // Cancelled Adama order excluded
  assert.equal(zones[0].zoneKey, 'store_pickup_bole');
  assert.equal(zones[0].revenue, 380);
  assert.equal(zones[1].zoneKey, 'regional_major');
  assert.equal(zones[1].shippingCollected, 9);
});

test('clampDefaultCostPercent clamps values safely', () => {
  assert.equal(clampDefaultCostPercent(1), 5);
  assert.equal(clampDefaultCostPercent(150), 95);
  assert.equal(clampDefaultCostPercent(Number.NaN), 55);
});

test('buildProfitAndZoneCsv emits UTF-8 BOM and product/zone sections', () => {
  const profit = computeProfitAndMarginReport(PRODUCTS, ORDERS, 55);
  const zones = computeDeliveryZoneRevenue(ORDERS);
  const csv = buildProfitAndZoneCsv(profit, zones);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('Product Profit,Velocity Carbon Pro'));
  assert.ok(csv.includes('Delivery Zone,Bole Store Pickup'));
});
