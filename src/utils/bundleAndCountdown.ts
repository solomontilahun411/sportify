import type { Product } from '../types/store';

export const BUNDLE_DISCOUNT_PERCENT = 15;
export const BUNDLE_MIN_ITEMS = 2;
export const BUNDLE_MAX_ITEMS = 3;
export const BUNDLE_COUPON_CODE = 'KIT15';
export const DEFAULT_DROP_DURATION_MS = 48 * 60 * 60 * 1000;

export type BundleSlotId = 'footwear' | 'apparel' | 'gear';

export interface BundleSlotConfig {
  id: BundleSlotId;
  label: string;
  subtitle: string;
  categories: Product['category'][];
}

export const BUNDLE_SLOTS: BundleSlotConfig[] = [
  {
    id: 'footwear',
    label: '01. Footwear',
    subtitle: 'Running, court, or terrace shoes',
    categories: ['running-shoes', 'basketball-shoes', 'lifestyle-sneakers'],
  },
  {
    id: 'apparel',
    label: '02. Apparel',
    subtitle: 'Outerwear, fleece, or training layers',
    categories: ['sportswear', 'training-clothes'],
  },
  {
    id: 'gear',
    label: '03. Gear & Bags',
    subtitle: 'Packs, mats, or recovery essentials',
    categories: ['accessories'],
  },
];

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
  totalMs: number;
}

export function getOrCreateDropTargetMs(
  storage: Pick<Storage, 'getItem' | 'setItem'> | null,
  nowMs: number = Date.now(),
  storageKey: string = 'sportify_drop_target_ms',
  durationMs: number = DEFAULT_DROP_DURATION_MS
): number {
  if (storage) {
    try {
      const saved = Number(storage.getItem(storageKey));
      if (Number.isFinite(saved) && saved > nowMs + 60_000) {
        return saved;
      }
    } catch {
      // ignore storage read errors
    }
  }
  const target = nowMs + durationMs;
  if (storage) {
    try {
      storage.setItem(storageKey, String(target));
    } catch {
      // ignore storage write errors
    }
  }
  return target;
}

export function computeCountdown(targetMs: number, nowMs: number = Date.now()): CountdownParts {
  const diff = Math.max(0, Math.floor(targetMs - nowMs));
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true, totalMs: 0 };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, expired: false, totalMs: diff };
}

export function padCountdownUnit(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function getProductsForBundleSlot(
  products: Product[],
  slotId: BundleSlotId,
  limit: number = 4
): Product[] {
  const config = BUNDLE_SLOTS.find((s) => s.id === slotId);
  if (!config) return [];
  return products
    .filter((p) => p.stock > 0 && config.categories.includes(p.category))
    .slice(0, limit);
}

export interface BundleSummary {
  itemCount: number;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
  unlocked: boolean;
  itemsNeeded: number;
}

export function computeBundleSummary(selectedProducts: Array<Pick<Product, 'price'>>): BundleSummary {
  const itemCount = selectedProducts.length;
  const subtotal = selectedProducts.reduce((sum, p) => sum + p.price, 0);
  const unlocked = itemCount >= BUNDLE_MIN_ITEMS;
  const discountPercent = unlocked ? BUNDLE_DISCOUNT_PERCENT : 0;
  const discountAmount = unlocked ? Math.round((subtotal * BUNDLE_DISCOUNT_PERCENT) / 100) : 0;
  const total = Math.max(0, subtotal - discountAmount);
  const itemsNeeded = Math.max(0, BUNDLE_MIN_ITEMS - itemCount);
  return {
    itemCount,
    subtotal,
    discountPercent,
    discountAmount,
    total,
    unlocked,
    itemsNeeded,
  };
}
