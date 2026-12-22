import type { Order, OrderStatus, Product, User } from '../types/store';

export interface SearchResult {
  matches: Product[];
  totalMatches: number;
}

export interface CatalogFacets {
  sizes: string[];
  colors: string[];
}

export interface RevenueBucket {
  label: string;
  orderRevenue: number;
  salesIndex: number;
  units: number;
}

export interface OrderStatusBucket {
  status: OrderStatus;
  count: number;
  revenue: number;
}

export interface InventoryHealthSummary {
  healthy: number;
  lowStock: number;
  outOfStock: number;
  totalUnits: number;
}

export interface TopProductRow {
  productId: string;
  name: string;
  categoryLabel: string;
  image: string;
  price: number;
  stock: number;
  unitsSold: number;
  revenue: number;
  reviewCount: number;
  rating: number;
}

export interface CustomerSummary {
  key: string;
  id?: string;
  name: string;
  email: string;
  role: 'customer' | 'admin' | 'guest';
  memberSince: string;
  clubPoints: number;
  orderCount: number;
  totalSpent: number;
  lastOrderDate: string | null;
  orders: Order[];
}

const KNOWN_COLOR_FAMILIES = [
  'Black',
  'White',
  'Taupe',
  'Olive',
  'Cobalt',
  'Cream',
  'Grey',
  'Slate',
  'Charcoal',
  'Stone',
  'Graphite',
  'Espresso',
  'Crimson',
  'Forest',
  'Pine',
  'Bone',
  'Sand',
  'Volt',
  'Navy',
];

const APPAREL_SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const ORDER_STATUS_ORDER: OrderStatus[] = [
  'Pending Payment',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

function sizeSortRank(size: string): [number, number, string] {
  const apparelIdx = APPAREL_SIZE_ORDER.indexOf(size);
  if (apparelIdx >= 0) return [0, apparelIdx, size];

  const youthMatch = /^US\s+(\d+(?:\.\d+)?)Y$/i.exec(size);
  if (youthMatch) return [1, Number(youthMatch[1]), size];

  const adultShoeMatch = /^US\s+(\d+(?:\.\d+)?)$/i.exec(size);
  if (adultShoeMatch) return [2, Number(adultShoeMatch[1]), size];

  if (size.toLowerCase() === 'one size') return [3, 0, size];
  return [4, 0, size];
}

export function sortCatalogSizes(sizes: string[]): string[] {
  return [...sizes].sort((a, b) => {
    const ra = sizeSortRank(a);
    const rb = sizeSortRank(b);
    if (ra[0] !== rb[0]) return ra[0] - rb[0];
    if (ra[1] !== rb[1]) return ra[1] - rb[1];
    return ra[2].localeCompare(rb[2]);
  });
}

export function searchProducts(products: Product[], query: string, limit = 6): SearchResult {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    const popular = [...products]
      .sort((a, b) => Number(Boolean(b.isTrending)) - Number(Boolean(a.isTrending)) || b.reviewCount - a.reviewCount)
      .slice(0, limit);
    return { matches: popular, totalMatches: products.length };
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const scored: { product: Product; score: number }[] = [];

  for (const product of products) {
    const nameLower = product.name.toLowerCase();
    const subtitleLower = product.subtitle.toLowerCase();
    const categoryLower = product.categoryLabel.toLowerCase();
    const sportLower = product.sportLabel.toLowerCase();
    const skuLower = product.sku.toLowerCase();
    const colorsLower = product.colors.map((c) => c.name.toLowerCase()).join(' ');
    const hay = `${nameLower} ${subtitleLower} ${categoryLower} ${sportLower} ${skuLower} ${colorsLower}`;

    const allMatch = tokens.every((tok) => hay.includes(tok));
    if (!allMatch) continue;

    let score = 0;
    if (nameLower.startsWith(trimmed)) score += 100;
    else if (nameLower.includes(trimmed)) score += 60;
    if (skuLower === trimmed) score += 90;
    else if (skuLower.includes(trimmed)) score += 35;
    if (categoryLower.includes(trimmed) || sportLower.includes(trimmed)) score += 25;
    if (colorsLower.includes(trimmed)) score += 20;
    if (subtitleLower.includes(trimmed)) score += 15;
    score += Math.min(10, product.reviewCount / 20);

    scored.push({ product, score });
  }

  scored.sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name));

  return {
    matches: scored.slice(0, limit).map((s) => s.product),
    totalMatches: scored.length,
  };
}

export function extractCatalogFacets(products: Product[]): CatalogFacets {
  const sizeSet = new Set<string>();
  const colorSet = new Set<string>();

  for (const product of products) {
    for (const sz of product.sizes) {
      sizeSet.add(sz);
    }
    for (const col of product.colors) {
      const lower = col.name.toLowerCase();
      for (const family of KNOWN_COLOR_FAMILIES) {
        if (lower.includes(family.toLowerCase())) {
          colorSet.add(family);
        }
      }
    }
  }

  const colors = Array.from(colorSet).sort((a, b) => a.localeCompare(b));
  return {
    sizes: sortCatalogSizes(Array.from(sizeSet)),
    colors,
  };
}

export function computeCategoryOrSportSales(
  products: Product[],
  orders: Order[],
  mode: 'category' | 'sport'
): RevenueBucket[] {
  const productById = new Map<string, Product>();
  const buckets = new Map<string, RevenueBucket>();

  for (const product of products) {
    productById.set(product.id, product);
    const label = mode === 'category' ? product.categoryLabel : product.sportLabel;
    const existing = buckets.get(label) ?? {
      label,
      orderRevenue: 0,
      salesIndex: 0,
      units: 0,
    };
    const velocityWeight = Math.max(1, 20 - Math.min(18, product.stock));
    existing.salesIndex += Math.round(product.price * velocityWeight);
    buckets.set(label, existing);
  }

  for (const order of orders) {
    if (order.status === 'Cancelled') continue;
    for (const item of order.items) {
      const product = productById.get(item.productId);
      if (!product) continue;
      const label = mode === 'category' ? product.categoryLabel : product.sportLabel;
      const existing = buckets.get(label) ?? {
        label,
        orderRevenue: 0,
        salesIndex: 0,
        units: 0,
      };
      existing.orderRevenue += Math.round(item.price * item.quantity);
      existing.units += item.quantity;
      buckets.set(label, existing);
    }
  }

  return Array.from(buckets.values()).sort(
    (a, b) => b.orderRevenue - a.orderRevenue || b.salesIndex - a.salesIndex
  );
}

export function computeOrderStatusBreakdown(orders: Order[]): OrderStatusBucket[] {
  const map = new Map<OrderStatus, OrderStatusBucket>();
  for (const status of ORDER_STATUS_ORDER) {
    map.set(status, { status, count: 0, revenue: 0 });
  }
  for (const order of orders) {
    const entry = map.get(order.status) ?? { status: order.status, count: 0, revenue: 0 };
    entry.count += 1;
    entry.revenue += Number(order.total.toFixed(2));
    map.set(order.status, entry);
  }
  return ORDER_STATUS_ORDER.map((status) => map.get(status)!);
}

export function computeInventoryHealth(
  products: Product[],
  lowThreshold = 10
): InventoryHealthSummary {
  let healthy = 0;
  let lowStock = 0;
  let outOfStock = 0;
  let totalUnits = 0;

  for (const product of products) {
    totalUnits += Math.max(0, product.stock);
    if (product.stock <= 0) outOfStock += 1;
    else if (product.stock <= lowThreshold) lowStock += 1;
    else healthy += 1;
  }

  return { healthy, lowStock, outOfStock, totalUnits };
}

export function computeTopProducts(
  products: Product[],
  orders: Order[],
  limit = 6
): TopProductRow[] {
  const salesMap = new Map<string, { units: number; revenue: number }>();

  for (const order of orders) {
    if (order.status === 'Cancelled') continue;
    for (const item of order.items) {
      const current = salesMap.get(item.productId) ?? { units: 0, revenue: 0 };
      current.units += item.quantity;
      current.revenue += item.price * item.quantity;
      salesMap.set(item.productId, current);
    }
  }

  return products
    .map((p) => {
      const sold = salesMap.get(p.id) ?? { units: 0, revenue: 0 };
      return {
        productId: p.id,
        name: p.name,
        categoryLabel: p.categoryLabel,
        image: p.images[0] ?? '',
        price: p.price,
        stock: p.stock,
        unitsSold: sold.units,
        revenue: Math.round(sold.revenue),
        reviewCount: p.reviewCount,
        rating: p.rating,
      };
    })
    .sort(
      (a, b) =>
        b.revenue - a.revenue ||
        b.unitsSold - a.unitsSold ||
        b.reviewCount - a.reviewCount
    )
    .slice(0, limit);
}

export function computeCustomerSummaries(users: User[], orders: Order[]): CustomerSummary[] {
  const byEmail = new Map<string, CustomerSummary>();

  for (const user of users) {
    const key = user.email.toLowerCase();
    byEmail.set(key, {
      key,
      id: user.id,
      name: `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
      role: user.role,
      memberSince: user.memberSince,
      clubPoints: user.clubPoints,
      orderCount: 0,
      totalSpent: 0,
      lastOrderDate: null,
      orders: [],
    });
  }

  for (const order of orders) {
    const key = order.customerEmail.toLowerCase();
    let entry = byEmail.get(key);
    if (!entry) {
      entry = {
        key,
        name: order.customerName,
        email: order.customerEmail,
        role: 'guest',
        memberSince: order.createdAt,
        clubPoints: 0,
        orderCount: 0,
        totalSpent: 0,
        lastOrderDate: null,
        orders: [],
      };
      byEmail.set(key, entry);
    }

    entry.orders.push(order);
    entry.orderCount += 1;
    if (order.status !== 'Cancelled') {
      entry.totalSpent = Number((entry.totalSpent + order.total).toFixed(2));
    }
    if (!entry.lastOrderDate || order.createdAt > entry.lastOrderDate) {
      entry.lastOrderDate = order.createdAt;
    }
  }

  return Array.from(byEmail.values())
    .map((entry) => ({
      ...entry,
      orders: [...entry.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    }))
    .sort((a, b) => b.totalSpent - a.totalSpent || b.orderCount - a.orderCount || a.name.localeCompare(b.name));
}
