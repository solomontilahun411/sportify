import type { Gender, Product, ProductCategory, SportSlug } from '../types/store';
import { apiRequest } from './api';

interface ApiProductImage {
  id: number;
  image_url: string;
  is_primary: boolean;
}

interface ApiProductVariant {
  id: number;
  size: string;
  color_name: string;
  color_hex: string;
  stock: number;
}

interface ApiProduct {
  id: number;
  sku: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  category: number;
  category_name: string;
  sport: SportSlug;
  gender: Gender;
  price: string | number;
  original_price: string | number | null;
  discount_percent: number;
  is_new: boolean;
  is_featured: boolean;
  is_trending: boolean;
  specs: string[];
  images: ApiProductImage[];
  variants: ApiProductVariant[];
  created_at: string;
}

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

const SPORT_LABELS: Record<SportSlug, string> = {
  football: 'Football',
  basketball: 'Basketball',
  running: 'Running',
  'gym-training': 'Gym & Training',
  tennis: 'Tennis',
  outdoor: 'Outdoor',
};

function toCategorySlug(label: string): ProductCategory {
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const valid: ProductCategory[] = [
    'running-shoes',
    'basketball-shoes',
    'lifestyle-sneakers',
    'sportswear',
    'training-clothes',
    'accessories',
  ];
  return (valid.find((v) => v === slug) ?? 'sportswear') as ProductCategory;
}

export function mapApiProduct(p: ApiProduct): Product {
  const variants = p.variants ?? [];
  const sizes = Array.from(new Set(variants.map((v) => v.size)));
  const colorMap = new Map<string, string>();
  for (const v of variants) {
    if (!colorMap.has(v.color_name)) colorMap.set(v.color_name, v.color_hex);
  }
  const colors = Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex }));
  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);

  return {
    id: String(p.id),
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    subtitle: p.subtitle,
    description: p.description,
    price: Number(p.price),
    originalPrice: p.original_price ? Number(p.original_price) : undefined,
    discountPercent: p.discount_percent || undefined,
    category: toCategorySlug(p.category_name),
    categoryLabel: p.category_name,
    sport: p.sport,
    sportLabel: SPORT_LABELS[p.sport] ?? p.sport,
    gender: p.gender,
    sizes: sizes.length ? sizes : ['One Size'],
    colors: colors.length ? colors : [{ name: 'Core Black', hex: '#111111' }],
    images: p.images.map((i) => i.image_url),
    stock: totalStock,
    rating: 4.8,
    reviewCount: 0,
    isNew: p.is_new,
    isFeatured: p.is_featured,
    isTrending: p.is_trending,
    createdAt: p.created_at.slice(0, 10),
    specs: p.specs ?? [],
  };
}

export interface ProductQueryParams {
  search?: string;
  gender?: string;
  category?: string;
  sport?: string;
  size?: string;
  color?: string;
  min_price?: number;
  max_price?: number;
  ordering?: string;
  page?: number;
}

export const productService = {
  async list(params: ProductQueryParams = {}): Promise<{ count: number; results: Product[] }> {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== '') qs.set(key, String(val));
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const data = await apiRequest<PaginatedResponse<ApiProduct> | ApiProduct[]>(`/products/${suffix}`, {
      auth: false,
    });
    if (Array.isArray(data)) {
      return { count: data.length, results: data.map(mapApiProduct) };
    }
    return { count: data.count, results: data.results.map(mapApiProduct) };
  },

  async getBySlug(slug: string): Promise<Product> {
    const data = await apiRequest<ApiProduct>(`/products/${slug}/`, { auth: false });
    return mapApiProduct(data);
  },

  async delete(slug: string): Promise<void> {
    await apiRequest(`/products/${slug}/`, { method: 'DELETE' });
  },
};
