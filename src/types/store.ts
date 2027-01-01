export type Gender = 'men' | 'women' | 'kids' | 'unisex';

export type ProductCategory =
  | 'running-shoes'
  | 'basketball-shoes'
  | 'lifestyle-sneakers'
  | 'sportswear'
  | 'training-clothes'
  | 'accessories';

export type SportSlug =
  | 'football'
  | 'basketball'
  | 'running'
  | 'gym-training'
  | 'tennis'
  | 'outdoor';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  originalPrice?: number;
  costPrice?: number;
  discountPercent?: number;
  category: ProductCategory;
  categoryLabel: string;
  sport: SportSlug;
  sportLabel: string;
  gender: Gender;
  sizes: string[];
  colors: ProductColor[];
  images: string[];
  stock: number;
  rating: number;
  reviewCount: number;
  isNew?: boolean;
  isTrending?: boolean;
  isFeatured?: boolean;
  createdAt: string;
  specs: string[];
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verified: boolean;
  fitRating?: 'small' | 'true' | 'large';
  status?: 'approved' | 'hidden';
  createdAt: string;
}

export interface CartItem {
  key: string; // productId::size::color
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  originalPrice?: number;
  size: string;
  color: string;
  quantity: number;
  categoryLabel: string;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
  isDefault?: boolean;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  memberSince: string;
  clubPoints: number;
  addresses: Address[];
}

export type OrderStatus = 'Pending Payment' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';

export type DeliveryMethod = 'standard' | 'express' | 'next-day';

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  size: string;
  color: string;
  quantity: number;
}

export interface Order {
  id: string;
  userId?: string;
  customerEmail: string;
  customerName: string;
  shippingAddress: Omit<Address, 'id' | 'label'>;
  deliveryMethod: DeliveryMethod;
  paymentMethod:
    | 'stripe_sandbox'
    | 'paypal'
    | 'chapa'
    | 'telebirr'
    | 'cbe_birr'
    | 'chapa_telebirr'
    | 'cod';
  paymentReference?: string;
  paymentStatus:
    | 'Awaiting Provider Verification'
    | 'Cash on Delivery Pending'
    | 'Verified'
    | 'Rejected';
  paymentNote?: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  couponCode?: string;
  createdAt: string;
  trackingNumber: string;
  giftWrap?: boolean;
  giftNote?: string;
  giftCardCode?: string;
  giftCardApplied?: number;
  deliveryZone?: string;
  pickupLocation?: string;
  pointsRedeemed?: number;
  pointsDiscount?: number;
}

export interface Coupon {
  code: string;
  type: 'percent' | 'fixed' | 'shipping';
  value: number;
  minSubtotal: number;
  description: string;
  active?: boolean;
}

export interface EditorialArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readTime: string;
  image: string;
  publishedAt: string;
  body: string[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
