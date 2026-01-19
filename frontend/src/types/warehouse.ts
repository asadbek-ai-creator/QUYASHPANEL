export interface InventoryItem {
  category: string;
  total: number;
  available: number;
  reserved: number;
  value: number;
}

export interface InventoryResponse {
  success: boolean;
  data: Record<string, InventoryItem>;
}

export interface LowStockItem {
  category: string;
  available: number;
  threshold: number;
}

export interface LowStockResponse {
  success: boolean;
  data: LowStockItem[];
}

export interface BatchItem {
  id: string;
  category: string;
  quantity: number;
  unitCost: number;
  totalCost?: number;
  specs?: Record<string, unknown>;
}

export interface Batch {
  id: string;
  batchNumber: string;
  supplierId: string;
  status: 'pending' | 'in_transit' | 'arrived' | 'inspected' | 'stocked';
  totalCost: number;
  currency: string;
  estimatedArrival: string;
  actualArrival?: string;
  createdAt: string;
  supplier: {
    id: string;
    name: string;
    country?: string;
  };
  items: BatchItem[];
  supplyOrderId?: string;
}

export interface BatchesResponse {
  success: boolean;
  data: Batch[];
}

export interface WarehouseReportResponse {
  success: boolean;
  data: {
    inventory: Record<string, InventoryItem>;
    batches: {
      total: number;
      arrived: number;
      planned: number;
      totalValue: number;
    };
    lowStock: LowStockItem[];
    turnoverRate: number;
  };
}

// Category display names
export const CATEGORY_LABELS: Record<string, string> = {
  solar_panels: 'Solar Panels',
  inverters: 'Inverters',
  mounting_rails: 'Mounting Rails',
  batteries: 'Batteries',
  cables: 'Cables',
  connectors: 'Connectors',
  tools: 'Tools',
};

export function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] || category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}
