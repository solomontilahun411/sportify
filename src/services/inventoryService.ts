import { apiRequest } from './api';

export interface LowStockItem {
  id: number;
  product_id: number;
  sku: string;
  product_name: string;
  size: string;
  color_name: string;
  stock: number;
}

export interface InventoryMovementItem {
  id: number;
  variant: number;
  sku: string;
  product_name: string;
  delta: number;
  reason: 'restock' | 'order' | 'return' | 'adjustment';
  note: string;
  created_at: string;
}

export interface AdjustInventoryPayload {
  variantId?: number;
  productId?: number;
  delta?: number;
  setStock?: number;
  reason?: 'restock' | 'order' | 'return' | 'adjustment';
  note?: string;
}

export interface AdjustInventoryResponse {
  stock: number;
  updated: Array<{
    variant_id: number;
    product_id: number;
    sku: string;
    stock: number;
    delta: number;
    movement_id: number;
  }>;
}

export const inventoryService = {
  async listLowStock(threshold = 10): Promise<LowStockItem[]> {
    const data = await apiRequest<{ results: LowStockItem[] } | LowStockItem[]>(
      `/inventory/low-stock/?threshold=${encodeURIComponent(String(threshold))}`
    );
    return Array.isArray(data) ? data : data.results;
  },

  async listMovements(): Promise<InventoryMovementItem[]> {
    const data = await apiRequest<{ results: InventoryMovementItem[] } | InventoryMovementItem[]>(
      '/inventory/movements/'
    );
    return Array.isArray(data) ? data : data.results;
  },

  async adjustStock(payload: AdjustInventoryPayload): Promise<AdjustInventoryResponse> {
    return apiRequest<AdjustInventoryResponse>('/inventory/adjust/', {
      method: 'POST',
      body: {
        variant_id: payload.variantId,
        product_id: payload.productId,
        delta: payload.delta,
        set_stock: payload.setStock,
        reason: payload.reason ?? 'adjustment',
        note: payload.note ?? '',
      },
    });
  },
};
