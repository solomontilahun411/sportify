import type { CartItem, Product } from '../types/store';

export interface ShippingBarState {
  netSubtotal: number;
  remaining: number;
  percent: number;
  unlocked: boolean;
  winter20Remaining: number;
}

export function getShippingBarState(
  subtotal: number,
  discount: number,
  freeShippingThreshold: number
): ShippingBarState {
  const netSubtotal = Math.max(0, subtotal - discount);
  const threshold = Math.max(1, freeShippingThreshold);
  const remaining = Math.max(0, Math.round((threshold - netSubtotal) * 100) / 100);
  const percent = Math.min(100, Math.round((netSubtotal / threshold) * 100));
  const unlocked = remaining === 0 && netSubtotal > 0;
  const winter20Remaining = Math.max(0, Math.round((120 - subtotal) * 100) / 100);
  return { netSubtotal, remaining, percent, unlocked, winter20Remaining };
}

export function getBagUpsells(
  products: Product[],
  cartItems: CartItem[],
  shortfallForFreeShipping: number,
  limit = 3
): Product[] {
  const inBagIds = new Set(cartItems.map((i) => i.productId));
  const candidates = products.filter((p) => p.stock > 0 && !inBagIds.has(p.id));

  const scored = candidates.map((product) => {
    let score = 0;
    if (product.category === 'accessories') score += 5;
    if (shortfallForFreeShipping > 0) {
      // Favor items that get the customer over free shipping without overshooting wildly
      if (product.price >= shortfallForFreeShipping && product.price <= shortfallForFreeShipping + 80) {
        score += 6;
      } else if (product.price >= shortfallForFreeShipping) {
        score += 3;
      } else if (product.price <= 95) {
        score += 2;
      }
    } else if (product.price <= 100) {
      score += 4;
    }
    if (product.isTrending || product.isFeatured) score += 1;
    return { product, score };
  });

  return scored
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price)
    .slice(0, limit)
    .map((entry) => entry.product);
}

export function getProductImageForColorIndex(images: string[], colorIndex: number): string {
  if (!images || images.length === 0) return '';
  if (colorIndex <= 0) return images[0];
  return images[colorIndex % images.length] ?? images[0];
}

export interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalUrl: string;
}

export function buildSeoMetaForRoute(
  pathname: string,
  search: string,
  origin: string
): RouteSeoMeta {
  const safeOrigin = origin.replace(/\/$/, '');
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const canonicalUrl = `${safeOrigin}${cleanPath}`;
  const params = new URLSearchParams(search);

  if (cleanPath === '/catalog') {
    const gender = params.get('gender');
    const sport = params.get('sport');
    const sale = params.get('sale') === 'true';
    if (sale) {
      return {
        title: 'End of Year Sale — Up to 50% Off | SPORTIFY',
        description:
          'Save up to 50% on performance running shoes, basketball sneakers, training apparel, and athletic gear during the SPORTIFY End of Year Sale.',
        canonicalUrl,
      };
    }
    if (sport) {
      const label = sport.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      return {
        title: `${label} Footwear & Apparel | SPORTIFY`,
        description: `Explore technical ${label.toLowerCase()} shoes, layers, and gear engineered for durability, comfort, and daily performance at SPORTIFY.`,
        canonicalUrl,
      };
    }
    if (gender) {
      const label = gender.charAt(0).toUpperCase() + gender.slice(1);
      return {
        title: `${label}’s Athletic Gear & Shoes | SPORTIFY`,
        description: `Shop SPORTIFY ${label.toLowerCase()}’s running shoes, training layers, hoodies, and everyday sneakers with free shipping over $100.`,
        canonicalUrl,
      };
    }
    return {
      title: 'Shop Full Athletic Catalog | SPORTIFY',
      description:
        'Browse all SPORTIFY sneakers, running shoes, track jackets, and training accessories. Filter by sport, size, color, and price.',
      canonicalUrl,
    };
  }

  if (cleanPath === '/wishlist') {
    return {
      title: 'Saved Wishlist | SPORTIFY',
      description: 'Review your saved SPORTIFY footwear, apparel, and training gear favorites and add them to your bag anytime.',
      canonicalUrl,
    };
  }

  if (cleanPath === '/checkout') {
    return {
      title: 'Checkout | SPORTIFY',
      description: 'Complete your SPORTIFY order with saved addresses, delivery date estimates, promo codes, and Club points rewards.',
      canonicalUrl,
    };
  }

  if (cleanPath === '/orders') {
    return {
      title: 'Orders & Tracking | SPORTIFY',
      description: 'Track your SPORTIFY shipments, inspect order summaries, and print official invoices anytime.',
      canonicalUrl,
    };
  }

  if (cleanPath === '/account') {
    return {
      title: 'Sportify Club Account | SPORTIFY',
      description: 'Manage your Sportify Club tier, loyalty points, saved shipping addresses, and order history.',
      canonicalUrl,
    };
  }

  if (cleanPath === '/admin') {
    return {
      title: 'Admin Console | SPORTIFY',
      description: 'Manage SPORTIFY catalog inventory, orders, promo codes, customer insights, and sales analytics.',
      canonicalUrl,
    };
  }

  if (cleanPath === '/about') {
    return {
      title: 'About SPORTIFY — Performance & Craft',
      description: 'Learn how SPORTIFY designs architectural sportswear, carbon-plated runners, and durable everyday athletic essentials.',
      canonicalUrl,
    };
  }

  if (cleanPath === '/contact') {
    return {
      title: 'Contact Support | SPORTIFY',
      description: 'Reach SPORTIFY customer care for sizing advice, returns, order tracking, or wholesale inquiries.',
      canonicalUrl,
    };
  }

  return {
    title: 'SPORTIFY — Sportswear, Running Shoes & Athletic Gear',
    description:
      'Shop SPORTIFY performance running shoes, basketball sneakers, training apparel, and lifestyle sportswear built for movement.',
    canonicalUrl,
  };
}
