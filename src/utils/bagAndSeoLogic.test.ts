import test from 'node:test';
import assert from 'node:assert/strict';
import type { CartItem, Product } from '../types/store';
import {
  buildSeoMetaForRoute,
  getBagUpsells,
  getProductImageForColorIndex,
  getShippingBarState,
} from './bagAndSeoLogic';

const products: Product[] = [
  {
    id: 'p1',
    slug: 'shoe-1',
    sku: 'S1',
    name: 'Apex Shoe',
    subtitle: '',
    description: '',
    price: 110,
    category: 'lifestyle-sneakers',
    categoryLabel: 'Lifestyle',
    sport: 'outdoor',
    sportLabel: 'Outdoor',
    gender: 'unisex',
    sizes: ['US 9'],
    colors: [{ name: 'Black', hex: '#000' }],
    images: ['/a.jpg', '/b.jpg'],
    stock: 10,
    rating: 4.8,
    reviewCount: 20,
    createdAt: '2026-12-01',
    specs: [],
  },
  {
    id: 'p2',
    slug: 'duffel-1',
    sku: 'D1',
    name: 'Utility Duffel',
    subtitle: '',
    description: '',
    price: 54,
    category: 'accessories',
    categoryLabel: 'Accessories',
    sport: 'outdoor',
    sportLabel: 'Outdoor',
    gender: 'unisex',
    sizes: ['One Size'],
    colors: [{ name: 'Black', hex: '#000' }],
    images: ['/c.jpg'],
    stock: 8,
    rating: 4.9,
    reviewCount: 40,
    isFeatured: true,
    createdAt: '2026-12-02',
    specs: [],
  },
  {
    id: 'p3',
    slug: 'sold-out-cap',
    sku: 'C1',
    name: 'Sold Out Item',
    subtitle: '',
    description: '',
    price: 30,
    category: 'accessories',
    categoryLabel: 'Accessories',
    sport: 'running',
    sportLabel: 'Running',
    gender: 'unisex',
    sizes: ['One Size'],
    colors: [{ name: 'Black', hex: '#000' }],
    images: ['/d.jpg'],
    stock: 0,
    rating: 4.5,
    reviewCount: 2,
    createdAt: '2026-12-03',
    specs: [],
  },
  {
    id: 'p4',
    slug: 'hoodie-1',
    sku: 'H1',
    name: 'Heavy Hoodie',
    subtitle: '',
    description: '',
    price: 92,
    category: 'sportswear',
    categoryLabel: 'Sportswear',
    sport: 'gym-training',
    sportLabel: 'Gym',
    gender: 'unisex',
    sizes: ['M'],
    colors: [{ name: 'Slate', hex: '#444' }],
    images: ['/e.jpg'],
    stock: 12,
    rating: 4.8,
    reviewCount: 15,
    createdAt: '2026-12-04',
    specs: [],
  },
];

const cartItem: CartItem = {
  key: 'p1::US 9::Black',
  productId: 'p1',
  slug: 'shoe-1',
  name: 'Apex Shoe',
  image: '/a.jpg',
  price: 110,
  size: 'US 9',
  color: 'Black',
  quantity: 1,
  categoryLabel: 'Lifestyle',
};

test('getShippingBarState computes remaining, percentage, unlocked, and WINTER20 hint', () => {
  const under = getShippingBarState(60, 0, 100);
  assert.equal(under.remaining, 40);
  assert.equal(under.percent, 60);
  assert.equal(under.unlocked, false);
  assert.equal(under.winter20Remaining, 60);

  const over = getShippingBarState(130, 10, 100);
  assert.equal(over.remaining, 0);
  assert.equal(over.percent, 100);
  assert.equal(over.unlocked, true);
  assert.equal(over.winter20Remaining, 0);
});

test('getBagUpsells excludes items in bag and out of stock, prioritizes closing shortfall', () => {
  const upsells = getBagUpsells(products, [cartItem], 45, 2);
  assert.equal(upsells.length, 2);
  assert.equal(upsells[0].id, 'p2');
  assert.equal(upsells.some((p) => p.id === 'p1'), false);
  assert.equal(upsells.some((p) => p.id === 'p3'), false);
});

test('getProductImageForColorIndex cycles safely across available photos', () => {
  assert.equal(getProductImageForColorIndex(['/a.jpg', '/b.jpg'], 0), '/a.jpg');
  assert.equal(getProductImageForColorIndex(['/a.jpg', '/b.jpg'], 1), '/b.jpg');
  assert.equal(getProductImageForColorIndex(['/a.jpg', '/b.jpg'], 2), '/a.jpg');
  assert.equal(getProductImageForColorIndex([], 1), '');
});

test('buildSeoMetaForRoute produces tailored titles, descriptions, and canonical URLs', () => {
  const sale = buildSeoMetaForRoute('/catalog', '?sale=true', 'https://sportify.example/');
  assert.match(sale.title, /Sale/i);
  assert.equal(sale.canonicalUrl, 'https://sportify.example/catalog');

  const running = buildSeoMetaForRoute('/catalog', '?sport=running', 'https://sportify.example');
  assert.match(running.title, /Running/i);

  const home = buildSeoMetaForRoute('/', '', 'https://sportify.example');
  assert.match(home.title, /SPORTIFY/);
  assert.equal(home.canonicalUrl, 'https://sportify.example/');
});
