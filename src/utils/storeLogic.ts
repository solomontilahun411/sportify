import type { Coupon, Product, Review } from '../types/store';

export type InventoryStatus = 'Out of Stock' | 'Low Stock' | 'In Stock';

export const LOW_STOCK_THRESHOLD = 10;

export function normalizeCouponCode(rawCode: string): string {
  return rawCode.trim().toUpperCase().replace(/\s+/g, '');
}

export function validateCoupon(
  coupons: Coupon[],
  rawCode: string,
  subtotal: number
): { ok: true; coupon: Coupon; message: string } | { ok: false; message: string } {
  const code = normalizeCouponCode(rawCode);
  if (!code) {
    return { ok: false, message: 'Please enter a promo code.' };
  }
  const found = coupons.find((c) => normalizeCouponCode(c.code) === code);
  if (!found) {
    return { ok: false, message: 'Invalid promo code. Check active offers and try again.' };
  }
  if (found.active === false) {
    return { ok: false, message: `Code ${found.code} is currently paused.` };
  }
  if (subtotal < found.minSubtotal) {
    return {
      ok: false,
      message: `Code ${found.code} requires a minimum subtotal of $${found.minSubtotal}.`,
    };
  }
  return {
    ok: true,
    coupon: found,
    message: `${found.code} applied: ${found.description}`,
  };
}

export function calculateCouponDiscount(coupon: Coupon | null, subtotal: number): number {
  if (!coupon || coupon.active === false || subtotal < coupon.minSubtotal) return 0;
  if (coupon.type === 'percent') {
    const pct = Math.max(0, Math.min(100, coupon.value));
    return Math.round((subtotal * pct) / 100);
  }
  if (coupon.type === 'fixed') {
    return Math.min(subtotal, Math.max(0, coupon.value));
  }
  return 0;
}

export function adjustStockQuantity(currentStock: number, delta: number): number {
  const safeCurrent = Number.isFinite(currentStock) ? Math.floor(currentStock) : 0;
  const safeDelta = Number.isFinite(delta) ? Math.floor(delta) : 0;
  return Math.max(0, safeCurrent + safeDelta);
}

export function classifyInventoryStatus(
  stock: number,
  threshold: number = LOW_STOCK_THRESHOLD
): InventoryStatus {
  if (stock <= 0) return 'Out of Stock';
  if (stock <= threshold) return 'Low Stock';
  return 'In Stock';
}

export function computeProductRating(
  reviews: Review[],
  productId: string,
  fallbackRating: number,
  fallbackCount: number
): { rating: number; reviewCount: number } {
  const visible = reviews.filter((r) => r.productId === productId && r.status !== 'hidden');
  if (visible.length === 0) {
    return { rating: fallbackRating, reviewCount: fallbackCount };
  }
  const sum = visible.reduce((acc, r) => acc + r.rating, 0);
  return {
    rating: Number((sum / visible.length).toFixed(1)),
    reviewCount: visible.length,
  };
}

export function mergeSeedProducts(existing: Product[], seed: Product[]): Product[] {
  const existingIds = new Set(existing.map((p) => p.id));
  const additions = seed.filter((p) => !existingIds.has(p.id));
  return additions.length > 0 ? [...existing, ...additions] : existing;
}

export function getSizeGuideTabForProduct(
  category: Product['category'],
  gender: Product['gender']
): 'footwear' | 'apparel' | 'kids' {
  if (gender === 'kids') return 'kids';
  if (
    category === 'running-shoes' ||
    category === 'basketball-shoes' ||
    category === 'lifestyle-sneakers'
  ) {
    return 'footwear';
  }
  return 'apparel';
}
