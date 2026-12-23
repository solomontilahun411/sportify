import test from 'node:test';
import assert from 'node:assert/strict';
import type { Product, Review } from '../types/store';
import {
  computeFitSummary,
  computeRatingBreakdown,
  filterAndSortReviews,
  getCompleteTheLook,
  getRecentlyViewedProducts,
  recordRecentlyViewed,
} from './adidasStorefront';

const mockProducts: Product[] = [
  {
    id: 'p1',
    slug: 'shoe-run',
    sku: 'S1',
    name: 'Run Shoe',
    subtitle: '',
    description: '',
    price: 120,
    category: 'running-shoes',
    categoryLabel: 'Running Shoes',
    sport: 'running',
    sportLabel: 'Running',
    gender: 'men',
    sizes: ['US 9'],
    colors: [{ name: 'Black', hex: '#000' }],
    images: ['/img1.jpg'],
    stock: 10,
    rating: 4.8,
    reviewCount: 10,
    createdAt: '2026-12-01',
    specs: [],
  },
  {
    id: 'p2',
    slug: 'jacket-run',
    sku: 'J1',
    name: 'Run Jacket',
    subtitle: '',
    description: '',
    price: 95,
    category: 'sportswear',
    categoryLabel: 'Sportswear',
    sport: 'running',
    sportLabel: 'Running',
    gender: 'men',
    sizes: ['M'],
    colors: [{ name: 'Black', hex: '#000' }],
    images: ['/img2.jpg'],
    stock: 10,
    rating: 4.7,
    reviewCount: 8,
    createdAt: '2026-12-02',
    specs: [],
  },
  {
    id: 'p3',
    slug: 'pack-outdoor',
    sku: 'A1',
    name: 'Training Pack',
    subtitle: '',
    description: '',
    price: 80,
    category: 'accessories',
    categoryLabel: 'Accessories',
    sport: 'running',
    sportLabel: 'Running',
    gender: 'unisex',
    sizes: ['One Size'],
    colors: [{ name: 'Black', hex: '#000' }],
    images: ['/img3.jpg'],
    stock: 10,
    rating: 4.9,
    reviewCount: 15,
    createdAt: '2026-12-03',
    specs: [],
  },
  {
    id: 'p4',
    slug: 'shoe-other',
    sku: 'S2',
    name: 'Another Run Shoe',
    subtitle: '',
    description: '',
    price: 140,
    category: 'running-shoes',
    categoryLabel: 'Running Shoes',
    sport: 'running',
    sportLabel: 'Running',
    gender: 'men',
    sizes: ['US 10'],
    colors: [{ name: 'White', hex: '#fff' }],
    images: ['/img4.jpg'],
    stock: 5,
    rating: 4.5,
    reviewCount: 4,
    createdAt: '2026-12-04',
    specs: [],
  },
];

const mockReviews: Review[] = [
  {
    id: 'r1',
    productId: 'p1',
    authorName: 'A',
    rating: 5,
    title: 'Amazing',
    comment: 'Great',
    verified: true,
    fitRating: 'true',
    createdAt: '2026-12-10',
  },
  {
    id: 'r2',
    productId: 'p1',
    authorName: 'B',
    rating: 4,
    title: 'Good',
    comment: 'Nice',
    verified: false,
    fitRating: 'large',
    createdAt: '2026-12-12',
  },
  {
    id: 'r3',
    productId: 'p1',
    authorName: 'C',
    rating: 2,
    title: 'Tight',
    comment: 'Snug',
    verified: true,
    fitRating: 'small',
    createdAt: '2026-12-08',
  },
];

test('recordRecentlyViewed deduplicates, prepends, and caps length', () => {
  const next = recordRecentlyViewed(['p1', 'p2', 'p3'], 'p2', 3);
  assert.deepEqual(next, ['p2', 'p1', 'p3']);

  const capped = recordRecentlyViewed(['p1', 'p2', 'p3'], 'p4', 3);
  assert.deepEqual(capped, ['p4', 'p1', 'p2']);
});

test('getRecentlyViewedProducts preserves order and excludes current item', () => {
  const result = getRecentlyViewedProducts(mockProducts, ['p3', 'p1', 'p2'], 'p1', 2);
  assert.deepEqual(
    result.map((p) => p.id),
    ['p3', 'p2']
  );
});

test('computeRatingBreakdown computes buckets, percents, and average', () => {
  const breakdown = computeRatingBreakdown(mockReviews);
  assert.equal(breakdown.total, 3);
  assert.equal(breakdown.average, 3.7);
  assert.equal(breakdown.buckets.find((b) => b.stars === 5)?.count, 1);
  assert.equal(breakdown.buckets.find((b) => b.stars === 5)?.percent, 33);
  assert.equal(breakdown.buckets.find((b) => b.stars === 3)?.count, 0);
});

test('computeFitSummary calculates average fit from reviews or category fallback', () => {
  const fromReviews = computeFitSummary(mockReviews, 'running-shoes');
  assert.equal(fromReviews.score, 50);
  assert.equal(fromReviews.label, 'True to Size');
  assert.equal(fromReviews.isEstimated, false);

  const smallReviews: Review[] = [
    { ...mockReviews[0], fitRating: 'small' },
    { ...mockReviews[1], fitRating: 'small' },
  ];
  assert.equal(computeFitSummary(smallReviews).label, 'Runs Small');

  const fallback = computeFitSummary([], 'sportswear');
  assert.equal(fallback.isEstimated, true);
  assert.equal(fallback.score, 56);
});

test('filterAndSortReviews filters by rating/verified and sorts properly', () => {
  const onlyFive = filterAndSortReviews(mockReviews, { ratingFilter: 5 });
  assert.deepEqual(
    onlyFive.map((r) => r.id),
    ['r1']
  );

  const verifiedLowest = filterAndSortReviews(mockReviews, {
    verifiedOnly: true,
    sortBy: 'lowest',
  });
  assert.deepEqual(
    verifiedLowest.map((r) => r.id),
    ['r3', 'r1']
  );

  const newest = filterAndSortReviews(mockReviews, { sortBy: 'newest' });
  assert.deepEqual(
    newest.map((r) => r.id),
    ['r2', 'r1', 'r3']
  );
});

test('getCompleteTheLook prioritizes apparel and accessories for footwear', () => {
  const picks = getCompleteTheLook(mockProducts, mockProducts[0], 3);
  assert.equal(picks.length, 3);
  assert.equal(picks[0].category, 'accessories');
  assert.equal(picks[1].category, 'sportswear');
  assert.equal(picks[2].id, 'p4');
});
