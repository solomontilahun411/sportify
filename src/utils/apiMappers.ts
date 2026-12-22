import type { Coupon, Review } from '../types/store';

export interface ApiCouponRecord {
  id: number;
  code: string;
  discount_type: 'percent' | 'fixed' | 'shipping';
  value: string | number;
  min_subtotal: string | number;
  active: boolean;
  expires_at?: string | null;
}

export interface ApiReviewRecord {
  id: number;
  product: number;
  author_name: string;
  rating: number;
  title: string;
  comment: string;
  verified_purchase: boolean;
  status?: 'approved' | 'hidden';
  created_at: string;
}

export interface ApiWishlistRecord {
  id: number;
  product: number;
  product_name?: string;
  product_slug?: string;
  price?: string | number;
  original_price?: string | number | null;
  product_image?: string;
  in_stock?: boolean;
  created_at?: string;
}

export function isNumericApiId(value: string): boolean {
  return /^\d+$/.test(value.trim());
}

export function formatCouponDescription(
  type: Coupon['type'],
  value: number,
  minSubtotal: number
): string {
  if (type === 'shipping') {
    return minSubtotal > 0
      ? `Free standard shipping on orders over $${minSubtotal}`
      : 'Free standard shipping on any order';
  }
  const offer = type === 'percent' ? `${value}% off` : `$${value} off`;
  return minSubtotal > 0 ? `${offer} orders over $${minSubtotal}` : offer;
}

export function mapApiCoupon(record: ApiCouponRecord): Coupon {
  const value = Number(record.value ?? 0);
  const minSubtotal = Number(record.min_subtotal ?? 0);
  return {
    code: String(record.code).trim().toUpperCase(),
    type: record.discount_type,
    value: Number.isFinite(value) ? value : 0,
    minSubtotal: Number.isFinite(minSubtotal) ? minSubtotal : 0,
    description: formatCouponDescription(
      record.discount_type,
      Number.isFinite(value) ? value : 0,
      Number.isFinite(minSubtotal) ? minSubtotal : 0
    ),
    active: record.active !== false,
  };
}

export function mapApiReviewRecord(record: ApiReviewRecord): Review {
  return {
    id: String(record.id),
    productId: String(record.product),
    authorName: record.author_name || 'Verified Athlete',
    rating: record.rating,
    title: record.title,
    comment: record.comment,
    verified: Boolean(record.verified_purchase),
    status: record.status === 'hidden' ? 'hidden' : 'approved',
    createdAt: record.created_at.slice(0, 10),
  };
}

export function mapApiWishlistProductIds(records: ApiWishlistRecord[]): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const item of records) {
    const id = String(item.product);
    if (!seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  return ids;
}
