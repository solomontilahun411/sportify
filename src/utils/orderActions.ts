import type { Order, Product } from '../types/store';
import { getDeliveryZoneById, type DeliveryZoneId } from './ethiopiaDeliveryAndClub';

export function canCustomerCancelOrder(order: Pick<Order, 'status'>): boolean {
  return order.status === 'Pending Payment' || order.status === 'Processing';
}

export function canAdminVerifyPayment(
  order: Pick<Order, 'status' | 'paymentStatus'>
): boolean {
  if (order.status === 'Cancelled') return false;
  return (
    order.paymentStatus === 'Awaiting Provider Verification' ||
    order.paymentStatus === 'Cash on Delivery Pending'
  );
}

export function restoreOrderItemsToProducts(
  products: Product[],
  order: Pick<Order, 'items'>
): Product[] {
  return products.map((prod) => {
    const qty = order.items
      .filter((item) => item.productId === prod.id)
      .reduce((sum, item) => sum + item.quantity, 0);
    if (!qty) return prod;
    return { ...prod, stock: prod.stock + qty };
  });
}

export function cancelOrderLocally(
  orders: Order[],
  products: Product[],
  orderId: string
):
  | { ok: true; orders: Order[]; products: Product[]; cancelled: Order }
  | { ok: false; reason: 'not_found' | 'not_cancellable' } {
  const target = orders.find((o) => o.id === orderId);
  if (!target) return { ok: false, reason: 'not_found' };
  if (!canCustomerCancelOrder(target)) {
    return { ok: false, reason: 'not_cancellable' };
  }
  const cancelled: Order = { ...target, status: 'Cancelled' };
  return {
    ok: true,
    orders: orders.map((o) => (o.id === orderId ? cancelled : o)),
    products: restoreOrderItemsToProducts(products, target),
    cancelled,
  };
}

export function applyPaymentVerificationLocally(
  orders: Order[],
  products: Product[],
  orderId: string,
  decision: 'approve' | 'reject',
  note?: string
):
  | { ok: true; orders: Order[]; products: Product[]; updated: Order; restocked: boolean }
  | { ok: false; reason: 'not_found' | 'cancelled' } {
  const target = orders.find((o) => o.id === orderId);
  if (!target) return { ok: false, reason: 'not_found' };
  if (decision === 'approve' && target.status === 'Cancelled') {
    return { ok: false, reason: 'cancelled' };
  }
  const cleanNote = note?.trim() ? note.trim().slice(0, 240) : undefined;
  if (decision === 'approve') {
    const updated: Order = {
      ...target,
      paymentStatus: 'Verified',
      paymentNote: cleanNote,
      status: target.status === 'Pending Payment' ? 'Processing' : target.status,
    };
    return {
      ok: true,
      orders: orders.map((o) => (o.id === orderId ? updated : o)),
      products,
      updated,
      restocked: false,
    };
  }

  const shouldRestock = target.status === 'Pending Payment';
  const updated: Order = {
    ...target,
    paymentStatus: 'Rejected',
    paymentNote: cleanNote,
    status: shouldRestock ? 'Cancelled' : target.status,
  };
  return {
    ok: true,
    orders: orders.map((o) => (o.id === orderId ? updated : o)),
    products: shouldRestock ? restoreOrderItemsToProducts(products, target) : products,
    updated,
    restocked: shouldRestock,
  };
}

const VALID_ZONE_IDS = new Set<DeliveryZoneId>([
  'store_pickup_bole',
  'addis_central',
  'addis_outer',
  'regional_adama',
  'regional_major',
  'international',
]);

const FALLBACK_DELIVERY_LABELS: Record<Order['deliveryMethod'], { en: string; am: string }> = {
  standard: { en: 'Standard Ground Shipping', am: 'መደበኛ መላኪያ' },
  express: { en: 'Express Air Delivery (2–3 Days)', am: 'ፈጣን መላኪያ (2–3 ቀናት)' },
  'next-day': { en: 'Next-Day Priority Courier', am: 'የሚቀጥለው ቀን ፈጣን መላኪያ' },
};

export function getOrderDeliverySummary(
  order: Pick<Order, 'deliveryMethod' | 'deliveryZone' | 'pickupLocation'>,
  lang: 'en' | 'am' = 'en'
): { label: string; isPickup: boolean; pickupAddress?: string; eta?: string } {
  const zoneId = order.deliveryZone as DeliveryZoneId | undefined;
  if (zoneId && VALID_ZONE_IDS.has(zoneId)) {
    const zone = getDeliveryZoneById(zoneId);
    return {
      label: lang === 'am' ? zone.labelAm : zone.labelEn,
      isPickup: Boolean(zone.isPickup),
      pickupAddress: order.pickupLocation || zone.pickupAddress,
      eta: lang === 'am' ? zone.etaAm : zone.etaEn,
    };
  }
  return {
    label: FALLBACK_DELIVERY_LABELS[order.deliveryMethod][lang],
    isPickup: false,
  };
}
