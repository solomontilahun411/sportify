import type { DeliveryMethod, OrderStatus } from '../types/store';
import { getDeliveryEstimate } from './checkoutLogic';

export type CurrencyCode = 'USD' | 'EUR' | 'ETB';

export interface CurrencyConfig {
  code: CurrencyCode;
  label: string;
  symbol: string;
  rate: number;
  decimals: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', label: 'USD ($)', symbol: '$', rate: 1, decimals: 2 },
  EUR: { code: 'EUR', label: 'EUR (€)', symbol: '€', rate: 0.92, decimals: 2 },
  ETB: { code: 'ETB', label: 'ETB (Br)', symbol: 'Br ', rate: 128, decimals: 0 },
};

export const CURRENCY_LIST: CurrencyConfig[] = [CURRENCIES.USD, CURRENCIES.EUR, CURRENCIES.ETB];

export function isCurrencyCode(value: string): value is CurrencyCode {
  return value === 'USD' || value === 'EUR' || value === 'ETB';
}

export function convertPrice(
  amountUsd: number,
  currency: CurrencyCode,
  rateOverride?: number
): number {
  const safe = Number.isFinite(amountUsd) ? amountUsd : 0;
  const rate =
    rateOverride !== undefined && Number.isFinite(rateOverride) && rateOverride > 0
      ? rateOverride
      : CURRENCIES[currency].rate;
  return safe * rate;
}

export function formatPrice(
  amountUsd: number,
  currency: CurrencyCode,
  options?: { compact?: boolean; rateOverride?: number }
): string {
  const cfg = CURRENCIES[currency];
  const converted = convertPrice(amountUsd, currency, options?.rateOverride);
  const compact = options?.compact ?? false;
  const isWhole = Math.abs(converted - Math.round(converted)) < 0.005;
  const digits = cfg.decimals === 0 || (compact && isWhole) ? 0 : cfg.decimals;
  const formatted = converted.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `${cfg.symbol}${formatted}`;
}

export const MAX_GIFT_NOTE_LENGTH = 200;

export function sanitizeGiftNote(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, MAX_GIFT_NOTE_LENGTH);
}

export interface TrackingStepMeta {
  status: Exclude<OrderStatus, 'Cancelled'>;
  label: string;
  detail: string;
  state: 'completed' | 'current' | 'upcoming';
}

const TIMELINE_DEFS: {
  status: Exclude<OrderStatus, 'Cancelled'>;
  label: string;
  detail: string;
}[] = [
  { status: 'Pending Payment', label: 'Order Placed', detail: 'Awaiting confirmation' },
  { status: 'Processing', label: 'Packed', detail: 'Prepared at warehouse' },
  { status: 'Shipped', label: 'In Transit', detail: 'Handed to courier' },
  { status: 'Delivered', label: 'Delivered', detail: 'Arrived at destination' },
];

export function getOrderTrackingState(params: {
  status: OrderStatus;
  deliveryMethod: DeliveryMethod;
}): {
  isCancelled: boolean;
  activeIndex: number;
  progressPercent: number;
  estimatedArrival: string;
  estimatedWindow: string;
  steps: TrackingStepMeta[];
} {
  const estimate = getDeliveryEstimate(params.deliveryMethod);
  if (params.status === 'Cancelled') {
    return {
      isCancelled: true,
      activeIndex: -1,
      progressPercent: 0,
      estimatedArrival: 'Cancelled',
      estimatedWindow: 'Order was cancelled',
      steps: TIMELINE_DEFS.map((d) => ({ ...d, state: 'upcoming' as const })),
    };
  }

  const found = TIMELINE_DEFS.findIndex((d) => d.status === params.status);
  const activeIndex = found >= 0 ? found : 0;
  const progressPercent = Math.round((activeIndex / (TIMELINE_DEFS.length - 1)) * 100);

  return {
    isCancelled: false,
    activeIndex,
    progressPercent,
    estimatedArrival: estimate.rangeLabel,
    estimatedWindow: estimate.windowText,
    steps: TIMELINE_DEFS.map((d, idx) => ({
      ...d,
      state: idx < activeIndex ? 'completed' : idx === activeIndex ? 'current' : 'upcoming',
    })),
  };
}
