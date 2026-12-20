import { apiRequest } from './api';

export interface ApiCartItem {
  id: number;
  variant: number;
  product_name: string;
  size: string;
  color: string;
  unit_price: string;
  quantity: number;
}

export interface ApiCart {
  id: number;
  items: ApiCartItem[];
  updated_at: string;
}

export const cartService = {
  getCart(): Promise<ApiCart> {
    return apiRequest<ApiCart>('/carts/');
  },

  addItem(variantId: number, quantity = 1): Promise<ApiCart> {
    return apiRequest<ApiCart>('/carts/add_item/', {
      method: 'POST',
      body: { variant: variantId, quantity },
    });
  },

  removeItem(itemId: number): Promise<ApiCart> {
    return apiRequest<ApiCart>(`/carts/items/${itemId}/`, {
      method: 'DELETE',
    });
  },
};
