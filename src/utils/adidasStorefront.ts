import type { Product, Review } from '../types/store';

export const RECENTLY_VIEWED_STORAGE_KEY = 'sportify_recently_viewed_v1';

export type ReviewSortOption = 'newest' | 'highest' | 'lowest';

export interface RatingBucket {
  stars: 5 | 4 | 3 | 2 | 1;
  count: number;
  percent: number;
}

export interface RatingBreakdown {
  total: number;
  average: number;
  buckets: RatingBucket[];
}

export interface FitSummary {
  score: number;
  label: 'Runs Small' | 'Slightly Small' | 'True to Size' | 'Slightly Large' | 'Runs Large';
  sampleCount: number;
  isEstimated: boolean;
}

export function recordRecentlyViewed(
  currentIds: string[],
  productId: string,
  maxItems = 6
): string[] {
  const cleaned = productId.trim();
  if (!cleaned) return currentIds.slice(0, maxItems);
  const next = [cleaned, ...currentIds.filter((id) => id !== cleaned)];
  return next.slice(0, maxItems);
}

export function loadRecentlyViewedIds(storage?: Pick<Storage, 'getItem'>): string[] {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!target) return [];
    const raw = target.getItem(RECENTLY_VIEWED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function saveRecentlyViewedId(
  productId: string,
  maxItems = 6,
  storage?: Pick<Storage, 'getItem' | 'setItem'>
): string[] {
  const current = loadRecentlyViewedIds(storage);
  const updated = recordRecentlyViewed(current, productId, maxItems);
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    target?.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or private browsing errors
  }
  return updated;
}

export function getRecentlyViewedProducts(
  products: Product[],
  viewedIds: string[],
  excludeProductId?: string,
  limit = 4
): Product[] {
  const map = new Map(products.map((p) => [p.id, p]));
  const result: Product[] = [];
  for (const id of viewedIds) {
    if (excludeProductId && id === excludeProductId) continue;
    const found = map.get(id);
    if (found) {
      result.push(found);
    }
    if (result.length >= limit) break;
  }
  return result;
}

export function computeRatingBreakdown(reviews: Review[]): RatingBreakdown {
  const counts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;

  for (const rev of reviews) {
    const clamped = Math.min(5, Math.max(1, Math.round(rev.rating))) as 1 | 2 | 3 | 4 | 5;
    counts[clamped] += 1;
    sum += clamped;
  }

  const total = reviews.length;
  const average = total > 0 ? Math.round((sum / total) * 10) / 10 : 0;

  const buckets: RatingBucket[] = ([5, 4, 3, 2, 1] as const).map((stars) => ({
    stars,
    count: counts[stars],
    percent: total > 0 ? Math.round((counts[stars] / total) * 100) : 0,
  }));

  return { total, average, buckets };
}

export function computeFitSummary(reviews: Review[], category?: Product['category']): FitSummary {
  const fitValues: number[] = [];
  for (const rev of reviews) {
    if (rev.fitRating === 'small') fitValues.push(20);
    else if (rev.fitRating === 'true') fitValues.push(50);
    else if (rev.fitRating === 'large') fitValues.push(80);
  }

  let score = 50;
  let isEstimated = false;

  if (fitValues.length > 0) {
    score = Math.round(fitValues.reduce((a, b) => a + b, 0) / fitValues.length);
  } else {
    isEstimated = true;
    if (category === 'basketball-shoes') score = 46;
    else if (category === 'sportswear') score = 56;
    else if (category === 'running-shoes') score = 50;
    else if (category === 'lifestyle-sneakers') score = 50;
    else score = 50;
  }

  let label: FitSummary['label'] = 'True to Size';
  if (score <= 30) label = 'Runs Small';
  else if (score <= 43) label = 'Slightly Small';
  else if (score <= 57) label = 'True to Size';
  else if (score <= 70) label = 'Slightly Large';
  else label = 'Runs Large';

  return {
    score,
    label,
    sampleCount: fitValues.length,
    isEstimated,
  };
}

export function filterAndSortReviews(
  reviews: Review[],
  options: {
    ratingFilter?: number | null;
    verifiedOnly?: boolean;
    sortBy?: ReviewSortOption;
  }
): Review[] {
  const { ratingFilter = null, verifiedOnly = false, sortBy = 'newest' } = options;

  let filtered = reviews.filter((rev) => {
    if (ratingFilter !== null && Math.round(rev.rating) !== ratingFilter) {
      return false;
    }
    if (verifiedOnly && !rev.verified) {
      return false;
    }
    return true;
  });

  filtered = [...filtered].sort((a, b) => {
    if (sortBy === 'highest') {
      if (b.rating !== a.rating) return b.rating - a.rating;
      return b.createdAt.localeCompare(a.createdAt);
    }
    if (sortBy === 'lowest') {
      if (a.rating !== b.rating) return a.rating - b.rating;
      return b.createdAt.localeCompare(a.createdAt);
    }
    return b.createdAt.localeCompare(a.createdAt);
  });

  return filtered;
}

const FOOTWEAR_CATEGORIES = new Set<Product['category']>([
  'running-shoes',
  'basketball-shoes',
  'lifestyle-sneakers',
]);

export function getCompleteTheLook(
  products: Product[],
  current: Product,
  limit = 4
): Product[] {
  const currentIsFootwear = FOOTWEAR_CATEGORIES.has(current.category);
  const currentIsAccessory = current.category === 'accessories';

  const candidates = products.filter((p) => p.id !== current.id);

  const scored = candidates.map((item) => {
    let score = 0;
    const itemIsFootwear = FOOTWEAR_CATEGORIES.has(item.category);
    const itemIsAccessory = item.category === 'accessories';
    const itemIsApparel = item.category === 'sportswear' || item.category === 'training-clothes';

    // Prioritize cross-category styling (complete outfit rather than clones)
    if (currentIsFootwear && (itemIsApparel || itemIsAccessory)) score += 6;
    else if (currentIsAccessory && (itemIsFootwear || itemIsApparel)) score += 6;
    else if (!currentIsFootwear && !currentIsAccessory && (itemIsFootwear || itemIsAccessory)) {
      score += 6;
    }

    if (item.category !== current.category) score += 2;
    if (item.sport === current.sport) score += 3;
    if (item.gender === current.gender || item.gender === 'unisex' || current.gender === 'unisex') {
      score += 2;
    }
    if (item.isFeatured || item.isTrending) score += 1;

    return { item, score };
  });

  return scored
    .sort((a, b) => b.score - a.score || b.item.rating - a.item.rating)
    .slice(0, limit)
    .map((entry) => entry.item);
}
