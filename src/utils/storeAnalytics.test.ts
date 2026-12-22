import assert from 'node:assert/strict';
import test from 'node:test';
import type { Order, Product, User } from '../types/store';
import {
  computeCategoryOrSportSales,
  computeCustomerSummaries,
  computeInventoryHealth,
  computeOrderStatusBreakdown,
  computeTopProducts,
  extractCatalogFacets,
  searchProducts,
} from './storeAnalytics';

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'p1',
    slug: 'trail-runner-olive',
    sku: 'SP-TR-01',
    name: 'Ridge Trail Runner',
    subtitle: 'All-terrain grip shoe',
    description: 'Grip shoe',
    price: 160,
    originalPrice: 190,
    discountPercent: 16,
    category: 'running-shoes',
    categoryLabel: 'Running Shoes',
    sport: 'outdoor',
    sportLabel: 'Outdoor',
    gender: 'unisex',
    sizes: ['US 13', 'US 8', 'US 10'],
    colors: [{ name: 'Olive Moss / Black', hex: '#465443' }],
    images: ['img1.jpg'],
    stock: 20,
    rating: 4.8,
    reviewCount: 40,
    isTrending: true,
    createdAt: '2025-11-01',
    specs: [],
  },
  {
    id: 'p2',
    slug: 'training-backpack',
    sku: 'SP-BP-02',
    name: 'Ballistic Pack',
    subtitle: 'Everyday gym backpack',
    description: 'Gym bag',
    price: 85,
    category: 'accessories',
    categoryLabel: 'Accessories',
    sport: 'gym-training',
    sportLabel: 'Gym & Training',
    gender: 'unisex',
    sizes: ['One Size'],
    colors: [{ name: 'Matte Graphite', hex: '#333333' }],
    images: ['img2.jpg'],
    stock: 6,
    rating: 4.6,
    reviewCount: 15,
    createdAt: '2025-11-02',
    specs: [],
  },
  {
    id: 'p3',
    slug: 'youth-sprint',
    sku: 'SP-YS-03',
    name: 'Junior Sprint',
    subtitle: 'Kids track runner',
    description: 'Kids shoe',
    price: 70,
    category: 'running-shoes',
    categoryLabel: 'Running Shoes',
    sport: 'running',
    sportLabel: 'Running',
    gender: 'kids',
    sizes: ['US 4Y', 'US 2Y', 'S'],
    colors: [{ name: 'Espresso / Stone', hex: '#4a3b32' }],
    images: ['img3.jpg'],
    stock: 0,
    rating: 4.9,
    reviewCount: 12,
    createdAt: '2025-11-03',
    specs: [],
  },
];

const SAMPLE_ORDERS: Order[] = [
  {
    id: 'SP-1001',
    userId: 'u1',
    customerEmail: 'hana@example.com',
    customerName: 'Hana Bekele',
    shippingAddress: {
      fullName: 'Hana Bekele',
      street: '100 Main St',
      city: 'Austin',
      state: 'TX',
      postalCode: '78701',
      country: 'USA',
      phone: '555-0100',
    },
    deliveryMethod: 'standard',
    paymentMethod: 'stripe_sandbox',
    paymentStatus: 'Verified',
    status: 'Delivered',
    items: [
      {
        productId: 'p1',
        name: 'Ridge Trail Runner',
        image: 'img1.jpg',
        price: 160,
        size: 'US 10',
        color: 'Olive Moss / Black',
        quantity: 2,
      },
    ],
    subtotal: 320,
    discount: 20,
    shipping: 0,
    total: 300,
    createdAt: '2025-11-10',
    trackingNumber: 'TRK-1',
  },
  {
    id: 'SP-1002',
    customerEmail: 'guest@example.com',
    customerName: 'Guest Buyer',
    shippingAddress: {
      fullName: 'Guest Buyer',
      street: '200 Elm St',
      city: 'Denver',
      state: 'CO',
      postalCode: '80202',
      country: 'USA',
      phone: '555-0200',
    },
    deliveryMethod: 'express',
    paymentMethod: 'cod',
    paymentStatus: 'Cash on Delivery Pending',
    status: 'Cancelled',
    items: [
      {
        productId: 'p2',
        name: 'Ballistic Pack',
        image: 'img2.jpg',
        price: 85,
        size: 'One Size',
        color: 'Matte Graphite',
        quantity: 1,
      },
    ],
    subtotal: 85,
    discount: 0,
    shipping: 15,
    total: 100,
    createdAt: '2025-11-12',
    trackingNumber: 'TRK-2',
  },
];

const SAMPLE_USERS: User[] = [
  {
    id: 'u1',
    firstName: 'Hana',
    lastName: 'Bekele',
    email: 'hana@example.com',
    role: 'customer',
    memberSince: '2024-05-01',
    clubPoints: 450,
    addresses: [],
  },
];

test('searchProducts matches name, SKU, and color and prioritizes name hits', () => {
  const byName = searchProducts(SAMPLE_PRODUCTS, 'trail', 5);
  assert.equal(byName.totalMatches, 1);
  assert.equal(byName.matches[0].id, 'p1');

  const bySku = searchProducts(SAMPLE_PRODUCTS, 'sp-bp-02', 5);
  assert.equal(bySku.matches[0].id, 'p2');

  const byColor = searchProducts(SAMPLE_PRODUCTS, 'graphite', 5);
  assert.equal(byColor.matches[0].id, 'p2');

  const empty = searchProducts(SAMPLE_PRODUCTS, '', 2);
  assert.equal(empty.matches.length, 2);
  assert.equal(empty.matches[0].id, 'p1');
});

test('extractCatalogFacets groups sizes in logical order and extracts new color families', () => {
  const facets = extractCatalogFacets(SAMPLE_PRODUCTS);
  assert.deepEqual(facets.sizes, ['S', 'US 2Y', 'US 4Y', 'US 8', 'US 10', 'US 13', 'One Size']);
  assert.ok(facets.colors.includes('Olive'));
  assert.ok(facets.colors.includes('Graphite'));
  assert.ok(facets.colors.includes('Espresso'));
  assert.ok(facets.colors.includes('Stone'));
});

test('computeCategoryOrSportSales excludes cancelled orders and supports both modes', () => {
  const byCat = computeCategoryOrSportSales(SAMPLE_PRODUCTS, SAMPLE_ORDERS, 'category');
  const running = byCat.find((b) => b.label === 'Running Shoes');
  const acc = byCat.find((b) => b.label === 'Accessories');
  assert.equal(running?.orderRevenue, 320);
  assert.equal(running?.units, 2);
  assert.equal(acc?.orderRevenue, 0);

  const bySport = computeCategoryOrSportSales(SAMPLE_PRODUCTS, SAMPLE_ORDERS, 'sport');
  assert.equal(bySport.find((b) => b.label === 'Outdoor')?.orderRevenue, 320);
});

test('computeOrderStatusBreakdown and computeInventoryHealth return accurate counts', () => {
  const breakdown = computeOrderStatusBreakdown(SAMPLE_ORDERS);
  assert.equal(breakdown.length, 5);
  assert.equal(breakdown.find((b) => b.status === 'Delivered')?.count, 1);
  assert.equal(breakdown.find((b) => b.status === 'Cancelled')?.count, 1);

  const health = computeInventoryHealth(SAMPLE_PRODUCTS, 10);
  assert.deepEqual(health, { healthy: 1, lowStock: 1, outOfStock: 1, totalUnits: 26 });
});

test('computeTopProducts and computeCustomerSummaries aggregate real order data and guests', () => {
  const top = computeTopProducts(SAMPLE_PRODUCTS, SAMPLE_ORDERS, 3);
  assert.equal(top[0].productId, 'p1');
  assert.equal(top[0].unitsSold, 2);
  assert.equal(top[0].revenue, 320);

  const customers = computeCustomerSummaries(SAMPLE_USERS, SAMPLE_ORDERS);
  assert.equal(customers.length, 2);
  const hana = customers.find((c) => c.email === 'hana@example.com');
  const guest = customers.find((c) => c.email === 'guest@example.com');
  assert.equal(hana?.totalSpent, 300);
  assert.equal(hana?.orderCount, 1);
  assert.equal(guest?.role, 'guest');
  assert.equal(guest?.totalSpent, 0);
  assert.equal(guest?.orderCount, 1);
});
