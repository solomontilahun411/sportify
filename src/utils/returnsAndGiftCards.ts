import type { Order } from '../types/store';
import { buildCsvDocument } from './adminReportsAndFit';

// ---------- Returns & Exchanges ----------

export type ReturnRequestType = 'return' | 'exchange';

export type ReturnRequestStatus =
  | 'Requested'
  | 'Approved'
  | 'In Transit'
  | 'Completed'
  | 'Rejected';

export const RETURN_REASONS = [
  'Wrong size / fit issue',
  'Changed my mind',
  'Item arrived damaged or defective',
  'Wrong item received',
  'Color or style different from expected',
] as const;

export const RETURN_STATUS_FLOW: ReturnRequestStatus[] = [
  'Requested',
  'Approved',
  'In Transit',
  'Completed',
  'Rejected',
];

export interface ReturnRequest {
  id: string;
  orderId: string;
  customerName: string;
  customerEmail: string;
  productId: string;
  productName: string;
  productImage: string;
  color: string;
  originalSize: string;
  quantity: number;
  unitPrice: number;
  type: ReturnRequestType;
  exchangeSize?: string;
  reason: string;
  note?: string;
  status: ReturnRequestStatus;
  createdAt: string;
  updatedAt: string;
}

export const RETURNS_STORAGE_KEY = 'sportify_return_requests_v1';

export function isOrderEligibleForReturn(order: Pick<Order, 'status'>): boolean {
  return order.status !== 'Cancelled';
}

export function createReturnRequest(
  existing: ReturnRequest[],
  input: {
    orderId: string;
    customerName: string;
    customerEmail: string;
    productId: string;
    productName: string;
    productImage: string;
    color: string;
    originalSize: string;
    quantity: number;
    unitPrice: number;
    type: ReturnRequestType;
    exchangeSize?: string;
    reason: string;
    note?: string;
  },
  nowIso?: string
): {
  ok: boolean;
  reason?: 'duplicate_open' | 'missing_exchange_size' | 'missing_reason' | 'invalid_quantity';
  requests: ReturnRequest[];
  added?: ReturnRequest;
} {
  const cleanReason = input.reason.trim();
  if (!cleanReason) {
    return { ok: false, reason: 'missing_reason', requests: existing };
  }
  if (!Number.isFinite(input.quantity) || input.quantity < 1) {
    return { ok: false, reason: 'invalid_quantity', requests: existing };
  }
  const cleanExchangeSize = input.exchangeSize?.trim() ?? '';
  if (input.type === 'exchange' && !cleanExchangeSize) {
    return { ok: false, reason: 'missing_exchange_size', requests: existing };
  }

  const hasOpenDuplicate = existing.some(
    (req) =>
      req.orderId === input.orderId &&
      req.productId === input.productId &&
      req.originalSize === input.originalSize &&
      req.status !== 'Rejected' &&
      req.status !== 'Completed'
  );
  if (hasOpenDuplicate) {
    return { ok: false, reason: 'duplicate_open', requests: existing };
  }

  const stamp = (nowIso ?? new Date().toISOString()).slice(0, 10);
  const randomDigits = Math.floor(10000 + Math.random() * 90000);
  const added: ReturnRequest = {
    id: `RMA-${randomDigits}`,
    orderId: input.orderId,
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail.trim().toLowerCase(),
    productId: input.productId,
    productName: input.productName,
    productImage: input.productImage,
    color: input.color,
    originalSize: input.originalSize,
    quantity: Math.floor(input.quantity),
    unitPrice: input.unitPrice,
    type: input.type,
    exchangeSize: input.type === 'exchange' ? cleanExchangeSize : undefined,
    reason: cleanReason,
    note: input.note?.trim().slice(0, 300) || undefined,
    status: 'Requested',
    createdAt: stamp,
    updatedAt: stamp,
  };

  return {
    ok: true,
    requests: [added, ...existing],
    added,
  };
}

export function updateReturnRequestStatus(
  existing: ReturnRequest[],
  id: string,
  status: ReturnRequestStatus,
  nowIso?: string
): ReturnRequest[] {
  const stamp = (nowIso ?? new Date().toISOString()).slice(0, 10);
  return existing.map((req) =>
    req.id === id ? { ...req, status, updatedAt: stamp } : req
  );
}

export function removeReturnRequest(existing: ReturnRequest[], id: string): ReturnRequest[] {
  return existing.filter((req) => req.id !== id);
}

export function buildReturnsCsv(requests: ReturnRequest[]): string {
  const headers = [
    'RMA ID',
    'Order ID',
    'Type',
    'Status',
    'Customer Name',
    'Customer Email',
    'Product',
    'Color',
    'Original Size',
    'Exchange Size',
    'Quantity',
    'Refund Value (USD)',
    'Reason',
    'Note',
    'Requested Date',
    'Updated Date',
  ];

  const rows = requests.map((req) => [
    req.id,
    req.orderId,
    req.type,
    req.status,
    req.customerName,
    req.customerEmail,
    req.productName,
    req.color,
    req.originalSize,
    req.exchangeSize ?? '',
    req.quantity,
    (req.unitPrice * req.quantity).toFixed(2),
    req.reason,
    req.note ?? '',
    req.createdAt,
    req.updatedAt,
  ]);

  return buildCsvDocument(headers, rows);
}

export function loadReturnRequests(): ReturnRequest[] {
  try {
    const raw = localStorage.getItem(RETURNS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ReturnRequest[]) : [];
  } catch {
    return [];
  }
}

export function saveReturnRequests(requests: ReturnRequest[]): void {
  try {
    localStorage.setItem(RETURNS_STORAGE_KEY, JSON.stringify(requests));
  } catch {
    // ignore storage errors
  }
}

// ---------- Digital Gift Cards ----------

export interface GiftCardRedemption {
  orderId: string;
  amount: number;
  date: string;
}

export interface GiftCard {
  id: string;
  code: string;
  initialAmount: number;
  balance: number;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  message?: string;
  active: boolean;
  createdAt: string;
  redemptions: GiftCardRedemption[];
}

export const GIFT_CARDS_STORAGE_KEY = 'sportify_gift_cards_v1';
export const GIFT_CARD_PRESETS = [25, 50, 100, 150, 200] as const;
export const MIN_GIFT_CARD_AMOUNT = 10;
export const MAX_GIFT_CARD_AMOUNT = 1000;

export const SEED_GIFT_CARDS: GiftCard[] = [
  {
    id: 'gc-seed-welcome',
    code: 'SPT-GIFT-2026-SAVE',
    initialAmount: 50,
    balance: 50,
    recipientName: 'SPORTIFY Member',
    recipientEmail: 'member@sportify.store',
    senderName: 'SPORTIFY Studio',
    message: 'Welcome to SPORTIFY. Use this demo card at checkout.',
    active: true,
    createdAt: '2026-01-15',
    redemptions: [],
  },
];

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomBlock(length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export function normalizeGiftCardCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, '');
}

export function generateGiftCardCode(existingCodes: string[] = []): string {
  const existingSet = new Set(existingCodes.map(normalizeGiftCardCode));
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = `SPT-${randomBlock(4)}-${randomBlock(4)}-${randomBlock(4)}`;
    if (!existingSet.has(candidate)) return candidate;
  }
  return `SPT-${Date.now().toString(36).toUpperCase().slice(-4)}-${randomBlock(4)}-${randomBlock(4)}`;
}

export function createGiftCard(
  existing: GiftCard[],
  input: {
    amount: number;
    recipientName: string;
    recipientEmail: string;
    senderName: string;
    message?: string;
    customCode?: string;
  },
  nowIso?: string
): {
  ok: boolean;
  reason?: 'invalid_amount' | 'missing_recipient' | 'invalid_email' | 'duplicate_code';
  cards: GiftCard[];
  added?: GiftCard;
} {
  const amount = Math.round(Number(input.amount) * 100) / 100;
  if (!Number.isFinite(amount) || amount < MIN_GIFT_CARD_AMOUNT || amount > MAX_GIFT_CARD_AMOUNT) {
    return { ok: false, reason: 'invalid_amount', cards: existing };
  }
  const recipientName = input.recipientName.trim();
  if (!recipientName) {
    return { ok: false, reason: 'missing_recipient', cards: existing };
  }
  const recipientEmail = input.recipientEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(recipientEmail)) {
    return { ok: false, reason: 'invalid_email', cards: existing };
  }

  const normalizedCustom = input.customCode ? normalizeGiftCardCode(input.customCode) : '';
  const code = normalizedCustom || generateGiftCardCode(existing.map((c) => c.code));
  if (existing.some((c) => normalizeGiftCardCode(c.code) === code)) {
    return { ok: false, reason: 'duplicate_code', cards: existing };
  }

  const stamp = (nowIso ?? new Date().toISOString()).slice(0, 10);
  const added: GiftCard = {
    id: `gc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    code,
    initialAmount: amount,
    balance: amount,
    recipientName,
    recipientEmail,
    senderName: input.senderName.trim() || 'A Friend',
    message: input.message?.trim().slice(0, 220) || undefined,
    active: true,
    createdAt: stamp,
    redemptions: [],
  };

  return {
    ok: true,
    cards: [added, ...existing],
    added,
  };
}

export function lookupGiftCard(cards: GiftCard[], rawCode: string): GiftCard | null {
  const target = normalizeGiftCardCode(rawCode);
  if (!target) return null;
  return cards.find((c) => normalizeGiftCardCode(c.code) === target) ?? null;
}

export function calculateGiftCardRedemption(
  cards: GiftCard[],
  rawCode: string,
  orderTotalBeforeGiftCard: number
): {
  ok: boolean;
  reason?: 'not_found' | 'disabled' | 'empty_balance' | 'zero_total';
  card?: GiftCard;
  amountToApply: number;
  remainingAfter: number;
} {
  const card = lookupGiftCard(cards, rawCode);
  if (!card) {
    return { ok: false, reason: 'not_found', amountToApply: 0, remainingAfter: 0 };
  }
  if (!card.active) {
    return { ok: false, reason: 'disabled', card, amountToApply: 0, remainingAfter: card.balance };
  }
  if (card.balance <= 0) {
    return { ok: false, reason: 'empty_balance', card, amountToApply: 0, remainingAfter: 0 };
  }
  const safeTotal = Math.max(0, Math.round(orderTotalBeforeGiftCard * 100) / 100);
  if (safeTotal <= 0) {
    return {
      ok: false,
      reason: 'zero_total',
      card,
      amountToApply: 0,
      remainingAfter: card.balance,
    };
  }
  const amountToApply = Math.round(Math.min(card.balance, safeTotal) * 100) / 100;
  const remainingAfter = Math.round((card.balance - amountToApply) * 100) / 100;

  return {
    ok: true,
    card,
    amountToApply,
    remainingAfter,
  };
}

export function redeemGiftCard(
  existing: GiftCard[],
  rawCode: string,
  amountToApply: number,
  orderId: string,
  nowIso?: string
): {
  ok: boolean;
  appliedAmount: number;
  cards: GiftCard[];
} {
  const target = normalizeGiftCardCode(rawCode);
  const stamp = (nowIso ?? new Date().toISOString()).slice(0, 10);
  let appliedAmount = 0;

  const updated = existing.map((card) => {
    if (normalizeGiftCardCode(card.code) !== target || !card.active || card.balance <= 0) {
      return card;
    }
    appliedAmount = Math.round(Math.min(card.balance, Math.max(0, amountToApply)) * 100) / 100;
    if (appliedAmount <= 0) return card;
    const nextBalance = Math.round((card.balance - appliedAmount) * 100) / 100;
    return {
      ...card,
      balance: nextBalance,
      redemptions: [
        { orderId, amount: appliedAmount, date: stamp },
        ...card.redemptions,
      ],
    };
  });

  return {
    ok: appliedAmount > 0,
    appliedAmount,
    cards: updated,
  };
}

export function toggleGiftCardActive(existing: GiftCard[], id: string): GiftCard[] {
  return existing.map((card) =>
    card.id === id ? { ...card, active: !card.active } : card
  );
}

export function getGiftCardStatusLabel(card: GiftCard): 'Disabled' | 'Depleted' | 'Partially Used' | 'Active' {
  if (!card.active) return 'Disabled';
  if (card.balance <= 0) return 'Depleted';
  if (card.balance < card.initialAmount) return 'Partially Used';
  return 'Active';
}

export function buildGiftCardsCsv(cards: GiftCard[]): string {
  const headers = [
    'Code',
    'Status',
    'Initial Amount (USD)',
    'Remaining Balance (USD)',
    'Recipient Name',
    'Recipient Email',
    'Sender Name',
    'Redemptions',
    'Created Date',
    'Message',
  ];

  const rows = cards.map((card) => [
    card.code,
    getGiftCardStatusLabel(card),
    card.initialAmount.toFixed(2),
    card.balance.toFixed(2),
    card.recipientName,
    card.recipientEmail,
    card.senderName,
    card.redemptions.length,
    card.createdAt,
    card.message ?? '',
  ]);

  return buildCsvDocument(headers, rows);
}

export function loadGiftCards(): GiftCard[] {
  try {
    const raw = localStorage.getItem(GIFT_CARDS_STORAGE_KEY);
    if (!raw) return [...SEED_GIFT_CARDS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [...SEED_GIFT_CARDS];
    return parsed as GiftCard[];
  } catch {
    return [...SEED_GIFT_CARDS];
  }
}

export function saveGiftCards(cards: GiftCard[]): void {
  try {
    localStorage.setItem(GIFT_CARDS_STORAGE_KEY, JSON.stringify(cards));
  } catch {
    // ignore storage errors
  }
}
