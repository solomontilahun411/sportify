export type SupportTicketStatus = 'open' | 'in_progress' | 'resolved';

export interface SupportMessageEntry {
  id: string;
  name: string;
  email: string;
  topic: string;
  orderNumber?: string;
  message: string;
  status: SupportTicketStatus;
  adminReply?: string;
  repliedAt?: string;
  createdAt: string;
}

const SUPPORT_STORAGE_KEY = 'sportify_support_messages_v1';

export function loadSupportMessages(): SupportMessageEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SUPPORT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SupportMessageEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveSupportMessages(entries: SupportMessageEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SUPPORT_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}

export function createSupportMessage(
  existing: SupportMessageEntry[],
  input: { name: string; email: string; topic: string; orderNumber?: string; message: string }
): { ok: true; entries: SupportMessageEntry[]; added: SupportMessageEntry } | { ok: false; error: string } {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const message = input.message.trim();
  if (name.length < 2) return { ok: false, error: 'Please enter your full name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (message.length < 5) {
    return { ok: false, error: 'Message must be at least 5 characters.' };
  }
  const added: SupportMessageEntry = {
    id: `sup-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name,
    email,
    topic: input.topic.trim() || 'Order Support',
    orderNumber: input.orderNumber?.trim() || undefined,
    message,
    status: 'open',
    createdAt: new Date().toISOString().slice(0, 10),
  };
  return { ok: true, entries: [added, ...existing], added };
}

export type DeliveryZoneId =
  | 'store_pickup_bole'
  | 'addis_central'
  | 'addis_outer'
  | 'regional_adama'
  | 'regional_major'
  | 'international';

export interface EthiopiaDeliveryZone {
  id: DeliveryZoneId;
  labelEn: string;
  labelAm: string;
  areasEn: string;
  areasAm: string;
  etaEn: string;
  etaAm: string;
  feeUsd: number;
  freeOverUsd?: number;
  isPickup?: boolean;
  pickupAddress?: string;
}

export const ETHIOPIA_DELIVERY_ZONES: EthiopiaDeliveryZone[] = [
  {
    id: 'store_pickup_bole',
    labelEn: 'Free Store Pickup — Bole Medhanialem',
    labelAm: 'ነጻ ከመደብር መውሰጃ — ቦሌ መድኃኔዓለም',
    areasEn: 'SPORTIFY Flagship Store, Edna Mall Road, Addis Ababa',
    areasAm: 'SPORTIFY ዋና መደብር፣ ኤድና ሞል አካባቢ፣ አዲስ አበባ',
    etaEn: 'Ready in 2–4 hours',
    etaAm: 'በ2–4 ሰዓት ውስጥ ዝግጁ',
    feeUsd: 0,
    isPickup: true,
    pickupAddress: 'SPORTIFY Flagship Store, Bole Medhanialem, Addis Ababa',
  },
  {
    id: 'addis_central',
    labelEn: 'Addis Ababa — Bole, Kazanchis, CMC, Ayat',
    labelAm: 'አዲስ አበባ — ቦሌ፣ ካዛንቺስ፣ ሲኤምሲ፣ አያት',
    areasEn: 'Same-day / Next-day bike courier',
    areasAm: 'በዕለቱ ወይም በማግስቱ መልዕክተኛ',
    etaEn: 'Same day – 1 business day',
    etaAm: 'በዕለቱ – 1 የስራ ቀን',
    feeUsd: 3,
    freeOverUsd: 100,
  },
  {
    id: 'addis_outer',
    labelEn: 'Addis Ababa — Piassa, Merkato, Sarbet, Gerji, Mexico, Megenagna',
    labelAm: 'አዲስ አበባ — ፒያሳ፣ መርካቶ፣ ሳርቤት፣ ገርጂ፣ ሜክሲኮ፣ መገናኛ',
    areasEn: 'All other Addis Ababa sub-cities',
    areasAm: 'ሁሉም የአዲስ አበባ ክፍለ ከተሞች',
    etaEn: '1–2 business days',
    etaAm: '1–2 የስራ ቀናት',
    feeUsd: 4,
    freeOverUsd: 100,
  },
  {
    id: 'regional_adama',
    labelEn: 'Nearby Cities — Adama / Nazareth & Bishoftu',
    labelAm: 'ቅርብ ከተሞች — አዳማ / ናዝሬት እና ቢሾፍቱ',
    areasEn: 'Express regional van delivery',
    areasAm: 'ፈጣን የክልል መኪና መላኪያ',
    etaEn: '1–2 business days',
    etaAm: '1–2 የስራ ቀናት',
    feeUsd: 6,
  },
  {
    id: 'regional_major',
    labelEn: 'Major Regions — Hawassa, Bahir Dar, Dire Dawa, Mekelle, Gondar, Jimma',
    labelAm: 'ዋና ዋና ክልሎች — ሀዋሳ፣ ባህር ዳር፣ ድሬዳዋ፣ መቐለ፣ ጎንደር፣ ጅማ',
    areasEn: 'Insured air / intercity courier',
    areasAm: 'ዋስትና ያለው የአየር / የከተማ አቋራጭ መላኪያ',
    etaEn: '2–4 business days',
    etaAm: '2–4 የስራ ቀናት',
    feeUsd: 9,
  },
  {
    id: 'international',
    labelEn: 'International Shipping (Worldwide)',
    labelAm: 'ዓለም አቀፍ መላኪያ (ከኢትዮጵያ ውጪ)',
    areasEn: 'Tracked DHL / express courier',
    areasAm: 'ክትትል ያለው DHL / ፈጣን መላኪያ',
    etaEn: '5–9 business days',
    etaAm: '5–9 የስራ ቀናት',
    feeUsd: 15,
  },
];

export function getDeliveryZoneById(id: DeliveryZoneId): EthiopiaDeliveryZone {
  return ETHIOPIA_DELIVERY_ZONES.find((z) => z.id === id) ?? ETHIOPIA_DELIVERY_ZONES[1];
}

export function calculateZoneShippingFee(
  zoneId: DeliveryZoneId,
  subtotalUsd: number,
  freeShippingThresholdOverride?: number
): number {
  const zone = getDeliveryZoneById(zoneId);
  if (zone.isPickup) return 0;
  const threshold = zone.freeOverUsd !== undefined ? freeShippingThresholdOverride ?? zone.freeOverUsd : undefined;
  if (threshold !== undefined && subtotalUsd >= threshold) return 0;
  return zone.feeUsd;
}

// Sportify Club Points Redemption (100 pts = $5 discount, max 50% of order subtotal)
export const POINTS_REDEEM_STEP = 100;
export const DOLLARS_PER_REDEEM_STEP = 5;

export function getMaxRedeemablePoints(availablePoints: number, orderAmountUsd: number): number {
  const safePoints = Math.max(0, Math.floor(availablePoints));
  const safeAmount = Math.max(0, orderAmountUsd);
  const maxDiscountUsd = safeAmount * 0.5;
  const maxStepsByCap = Math.floor(maxDiscountUsd / DOLLARS_PER_REDEEM_STEP);
  const maxStepsByBalance = Math.floor(safePoints / POINTS_REDEEM_STEP);
  return Math.max(0, Math.min(maxStepsByCap, maxStepsByBalance) * POINTS_REDEEM_STEP);
}

export function calculateClubPointsDiscount(
  availablePoints: number,
  orderAmountUsd: number,
  requestedPoints: number
): { ok: true; pointsToRedeem: number; discountUsd: number } | { ok: false; error: string } {
  const pts = Math.floor(requestedPoints);
  if (pts <= 0) return { ok: true, pointsToRedeem: 0, discountUsd: 0 };
  if (pts < POINTS_REDEEM_STEP || pts % POINTS_REDEEM_STEP !== 0) {
    return {
      ok: false,
      error: `Redeem points in multiples of ${POINTS_REDEEM_STEP} (100 pts = $${DOLLARS_PER_REDEEM_STEP}).`,
    };
  }
  if (pts > Math.max(0, Math.floor(availablePoints))) {
    return { ok: false, error: 'You do not have enough Sportify Club points.' };
  }
  const maxAllowed = getMaxRedeemablePoints(availablePoints, orderAmountUsd);
  if (pts > maxAllowed) {
    return {
      ok: false,
      error: `Maximum redeemable for this order is ${maxAllowed} points (50% cap).`,
    };
  }
  const discountUsd = Number(((pts / POINTS_REDEEM_STEP) * DOLLARS_PER_REDEEM_STEP).toFixed(2));
  return { ok: true, pointsToRedeem: pts, discountUsd };
}
