import type { Coupon, DeliveryMethod } from '../types/store';

export interface ClubTierInfo {
  currentTier: 'Starter' | 'Silver' | 'Gold' | 'Apex Black';
  nextTier: 'Silver' | 'Gold' | 'Apex Black' | null;
  minPoints: number;
  nextThreshold: number | null;
  pointsToNext: number;
  progressPct: number;
  perks: string[];
}

export interface DeliveryEstimate {
  minDays: number;
  maxDays: number;
  rangeLabel: string;
  windowText: string;
}

export interface EligibleCoupon {
  coupon: Coupon;
  eligible: boolean;
  amountNeeded: number;
}

export function computeClubTier(points: number): ClubTierInfo {
  const safePoints = Math.max(0, Math.floor(points));

  if (safePoints >= 5000) {
    return {
      currentTier: 'Apex Black',
      nextTier: null,
      minPoints: 5000,
      nextThreshold: null,
      pointsToNext: 0,
      progressPct: 100,
      perks: [
        'Complimentary express shipping on all orders',
        'Private access to limited drops 48 hours early',
        'Extended 90-day unworn return window',
      ],
    };
  }

  if (safePoints >= 2500) {
    const progressPct = Math.round(((safePoints - 2500) / 2500) * 100);
    return {
      currentTier: 'Gold',
      nextTier: 'Apex Black',
      minPoints: 2500,
      nextThreshold: 5000,
      pointsToNext: 5000 - safePoints,
      progressPct,
      perks: [
        'Early access to seasonal releases 24 hours ahead',
        'Free standard shipping on orders over $60',
        'Priority exchange handling',
      ],
    };
  }

  if (safePoints >= 1000) {
    const progressPct = Math.round(((safePoints - 1000) / 1500) * 100);
    return {
      currentTier: 'Silver',
      nextTier: 'Gold',
      minPoints: 1000,
      nextThreshold: 2500,
      pointsToNext: 2500 - safePoints,
      progressPct,
      perks: [
        'Member-only seasonal promo codes',
        'Free standard shipping on orders over $100',
        'Extended 60-day wear guarantee',
      ],
    };
  }

  const progressPct = Math.round((safePoints / 1000) * 100);
  return {
    currentTier: 'Starter',
    nextTier: 'Silver',
    minPoints: 0,
    nextThreshold: 1000,
    pointsToNext: 1000 - safePoints,
    progressPct,
    perks: [
      'Earn 1 Club Point for every $1 spent',
      'Order tracking & saved wishlists',
      '60-day unworn returns',
    ],
  };
}

function addBusinessDays(start: Date, businessDays: number): Date {
  const result = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let remaining = Math.max(0, Math.floor(businessDays));
  while (remaining > 0) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) {
      remaining -= 1;
    }
  }
  return result;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatShortDate(date: Date): string {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}`;
}

export function getDeliveryEstimate(
  method: DeliveryMethod,
  baseDate: Date = new Date()
): DeliveryEstimate {
  const spec =
    method === 'next-day'
      ? { minDays: 1, maxDays: 1, windowText: '1 business day' }
      : method === 'express'
        ? { minDays: 2, maxDays: 3, windowText: '2–3 business days' }
        : { minDays: 4, maxDays: 6, windowText: '4–6 business days' };

  const minDate = addBusinessDays(baseDate, spec.minDays);
  const maxDate = addBusinessDays(baseDate, spec.maxDays);
  const rangeLabel =
    spec.minDays === spec.maxDays
      ? formatShortDate(minDate)
      : `${formatShortDate(minDate)} – ${formatShortDate(maxDate)}`;

  return {
    minDays: spec.minDays,
    maxDays: spec.maxDays,
    rangeLabel,
    windowText: spec.windowText,
  };
}

export function getEligibleCoupons(coupons: Coupon[], subtotal: number): EligibleCoupon[] {
  const safeSubtotal = Math.max(0, subtotal);
  return coupons
    .filter((coupon) => coupon.active !== false)
    .map((coupon) => {
      const amountNeeded = Math.max(0, Number((coupon.minSubtotal - safeSubtotal).toFixed(2)));
      return {
        coupon,
        eligible: amountNeeded === 0,
        amountNeeded,
      };
    })
    .sort((a, b) => Number(b.eligible) - Number(a.eligible) || a.amountNeeded - b.amountNeeded);
}

export function computePointsEarned(total: number): number {
  return Math.max(0, Math.floor(total));
}
