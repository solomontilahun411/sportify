import type { Order, Product } from '../types/store';
import { buildCsvDocument } from './adminReportsAndFit';
import { ETHIOPIA_DELIVERY_ZONES, type DeliveryZoneId } from './ethiopiaDeliveryAndClub';

export interface ProductProfitRow {
  productId: string;
  name: string;
  sku: string;
  categoryLabel: string;
  unitsSold: number;
  revenue: number;
  unitPriceAvg: number;
  unitCost: number;
  isExactCost: boolean;
  totalCost: number;
  netProfit: number;
  marginPercent: number;
}

export interface ProfitSummary {
  totalRevenue: number;
  totalDiscount: number;
  totalShippingCollected: number;
  totalCost: number;
  netProfit: number;
  marginPercent: number;
  exactCostProductsCount: number;
  estimatedCostProductsCount: number;
  productRows: ProductProfitRow[];
}

export interface DeliveryZoneRevenueRow {
  zoneKey: string;
  label: string;
  ordersCount: number;
  revenue: number;
  shippingCollected: number;
  sharePercent: number;
}

export function clampDefaultCostPercent(raw: number): number {
  if (!Number.isFinite(raw)) return 55;
  return Math.max(5, Math.min(95, Math.round(raw)));
}

export function computeProfitAndMarginReport(
  products: Product[],
  orders: Order[],
  defaultCostPercent = 55
): ProfitSummary {
  const costRatio = clampDefaultCostPercent(defaultCostPercent) / 100;
  const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
  const productById = new Map<string, Product>();
  let exactCostProductsCount = 0;
  for (const p of products) {
    productById.set(p.id, p);
    if (p.costPrice !== undefined && Number.isFinite(p.costPrice) && p.costPrice >= 0) {
      exactCostProductsCount += 1;
    }
  }
  const estimatedCostProductsCount = Math.max(0, products.length - exactCostProductsCount);

  let totalRevenue = 0;
  let totalDiscount = 0;
  let totalShippingCollected = 0;
  let totalCost = 0;

  const agg = new Map<
    string,
    {
      productId: string;
      name: string;
      sku: string;
      categoryLabel: string;
      unitsSold: number;
      revenue: number;
      cost: number;
      isExactCost: boolean;
    }
  >();

  for (const order of activeOrders) {
    totalRevenue += Math.max(0, order.subtotal - order.discount);
    totalDiscount += Math.max(0, order.discount);
    totalShippingCollected += Math.max(0, order.shipping);

    for (const item of order.items) {
      const prod = productById.get(item.productId);
      const hasExact =
        prod?.costPrice !== undefined &&
        Number.isFinite(prod.costPrice) &&
        prod.costPrice >= 0;
      const unitCost = hasExact ? prod!.costPrice! : item.price * costRatio;
      const itemRev = item.price * item.quantity;
      const itemCost = unitCost * item.quantity;
      totalCost += itemCost;

      const prev = agg.get(item.productId);
      if (prev) {
        prev.unitsSold += item.quantity;
        prev.revenue += itemRev;
        prev.cost += itemCost;
        prev.isExactCost = prev.isExactCost && hasExact;
      } else {
        agg.set(item.productId, {
          productId: item.productId,
          name: item.name,
          sku: prod?.sku ?? item.productId,
          categoryLabel: prod?.categoryLabel ?? 'Catalog',
          unitsSold: item.quantity,
          revenue: itemRev,
          cost: itemCost,
          isExactCost: hasExact,
        });
      }
    }
  }

  const productRows: ProductProfitRow[] = Array.from(agg.values())
    .map((entry) => {
      const netProfit = Math.round((entry.revenue - entry.cost) * 100) / 100;
      const marginPercent =
        entry.revenue > 0 ? Math.round((netProfit / entry.revenue) * 1000) / 10 : 0;
      return {
        productId: entry.productId,
        name: entry.name,
        sku: entry.sku,
        categoryLabel: entry.categoryLabel,
        unitsSold: entry.unitsSold,
        revenue: Math.round(entry.revenue * 100) / 100,
        unitPriceAvg:
          entry.unitsSold > 0 ? Math.round((entry.revenue / entry.unitsSold) * 100) / 100 : 0,
        unitCost:
          entry.unitsSold > 0 ? Math.round((entry.cost / entry.unitsSold) * 100) / 100 : 0,
        isExactCost: entry.isExactCost,
        totalCost: Math.round(entry.cost * 100) / 100,
        netProfit,
        marginPercent,
      };
    })
    .sort((a, b) => b.netProfit - a.netProfit);

  const roundedRev = Math.round(totalRevenue * 100) / 100;
  const roundedCost = Math.round(totalCost * 100) / 100;
  const netProfit = Math.round((roundedRev - roundedCost) * 100) / 100;
  const marginPercent =
    roundedRev > 0 ? Math.round((netProfit / roundedRev) * 1000) / 10 : 0;

  return {
    totalRevenue: roundedRev,
    totalDiscount: Math.round(totalDiscount * 100) / 100,
    totalShippingCollected: Math.round(totalShippingCollected * 100) / 100,
    totalCost: roundedCost,
    netProfit,
    marginPercent,
    exactCostProductsCount,
    estimatedCostProductsCount,
    productRows,
  };
}

function inferZoneLabel(order: Order): { key: string; label: string } {
  const zoneId = order.deliveryZone as DeliveryZoneId | undefined;
  if (zoneId) {
    const match = ETHIOPIA_DELIVERY_ZONES.find((z) => z.id === zoneId);
    if (match) {
      const shortLabels: Record<DeliveryZoneId, string> = {
        store_pickup_bole: 'Bole Store Pickup',
        addis_central: 'Addis Central (Bole/CMC)',
        addis_outer: 'Addis Other Sub-Cities',
        regional_adama: 'Adama / Bishoftu',
        regional_major: 'Major Regions',
        international: 'International',
      };
      return { key: match.id, label: shortLabels[match.id] };
    }
  }
  const city = (order.shippingAddress?.city || 'Unspecified').trim();
  const lower = city.toLowerCase();
  if (lower.includes('addis') || lower.includes('bole')) {
    return { key: 'addis_city', label: 'Addis Ababa' };
  }
  if (lower.includes('adama') || lower.includes('nazareth') || lower.includes('bishoftu')) {
    return { key: 'regional_adama', label: 'Adama / Bishoftu' };
  }
  if (
    lower.includes('hawassa') ||
    lower.includes('bahir dar') ||
    lower.includes('dire dawa') ||
    lower.includes('mekelle') ||
    lower.includes('gondar') ||
    lower.includes('jimma')
  ) {
    return { key: 'regional_major', label: 'Major Regions' };
  }
  return { key: `city_${lower}`, label: city };
}

export function computeDeliveryZoneRevenue(orders: Order[]): DeliveryZoneRevenueRow[] {
  const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
  const map = new Map<
    string,
    { zoneKey: string; label: string; ordersCount: number; revenue: number; shippingCollected: number }
  >();
  let totalRev = 0;

  for (const order of activeOrders) {
    const { key, label } = inferZoneLabel(order);
    totalRev += Math.max(0, order.total);
    const prev = map.get(key);
    if (prev) {
      prev.ordersCount += 1;
      prev.revenue += Math.max(0, order.total);
      prev.shippingCollected += Math.max(0, order.shipping);
    } else {
      map.set(key, {
        zoneKey: key,
        label,
        ordersCount: 1,
        revenue: Math.max(0, order.total),
        shippingCollected: Math.max(0, order.shipping),
      });
    }
  }

  return Array.from(map.values())
    .map((row) => ({
      ...row,
      revenue: Math.round(row.revenue * 100) / 100,
      shippingCollected: Math.round(row.shippingCollected * 100) / 100,
      sharePercent: totalRev > 0 ? Math.round((row.revenue / totalRev) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function buildProfitAndZoneCsv(
  profit: ProfitSummary,
  zones: DeliveryZoneRevenueRow[]
): string {
  const headers = [
    'Section',
    'Name / Zone',
    'SKU / Key',
    'Units / Orders',
    'Revenue (USD)',
    'Cost / Shipping (USD)',
    'Net Profit (USD)',
    'Margin / Share %',
    'Cost Basis',
  ];
  const rows: unknown[][] = [];
  for (const p of profit.productRows) {
    rows.push([
      'Product Profit',
      p.name,
      p.sku,
      p.unitsSold,
      p.revenue.toFixed(2),
      p.totalCost.toFixed(2),
      p.netProfit.toFixed(2),
      p.marginPercent.toFixed(1),
      p.isExactCost ? 'Exact' : 'Estimated',
    ]);
  }
  for (const z of zones) {
    rows.push([
      'Delivery Zone',
      z.label,
      z.zoneKey,
      z.ordersCount,
      z.revenue.toFixed(2),
      z.shippingCollected.toFixed(2),
      '',
      z.sharePercent.toFixed(1),
      '',
    ]);
  }
  return buildCsvDocument(headers, rows);
}
