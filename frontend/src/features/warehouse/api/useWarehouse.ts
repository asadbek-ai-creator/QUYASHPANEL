import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../api/mockClient';
import type {
  InventoryResponse,
  BatchesResponse,
  LowStockResponse,
  WarehouseReportResponse,
} from '../../../types/warehouse';

// Material Request types
export interface MaterialRequest {
  id: string;
  category: string;
  quantity: number;
  specs?: Record<string, string | number>;
  status: 'requested' | 'approved' | 'ordered' | 'delivered';
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
  projectId: string;
  project: {
    id: string;
    name: string;
    projectNumber: string;
  };
  brigadier: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

export interface MaterialRequestsResponse {
  success: boolean;
  data: MaterialRequest[];
}

// Query keys
export const warehouseKeys = {
  all: ['warehouse'] as const,
  inventory: () => [...warehouseKeys.all, 'inventory'] as const,
  batches: () => [...warehouseKeys.all, 'batches'] as const,
  batch: (id: string) => [...warehouseKeys.batches(), id] as const,
  lowStock: () => [...warehouseKeys.all, 'low-stock'] as const,
  report: () => [...warehouseKeys.all, 'report'] as const,
  materialRequests: () => [...warehouseKeys.all, 'material-requests'] as const,
  materialRequestsByStatus: (status?: string) => [...warehouseKeys.materialRequests(), { status }] as const,
};

/**
 * Fetch current inventory
 */
export function useInventory() {
  return useQuery({
    queryKey: warehouseKeys.inventory(),
    queryFn: async () => {
      const response = await api.get<InventoryResponse>('/warehouse/inventory');
      return response.data;
    },
  });
}

/**
 * Fetch all batches
 */
export function useBatches() {
  return useQuery({
    queryKey: warehouseKeys.batches(),
    queryFn: async () => {
      const response = await api.get<BatchesResponse>('/warehouse/batches');
      return response.data;
    },
  });
}

/**
 * Fetch low stock alerts
 */
export function useLowStock() {
  return useQuery({
    queryKey: warehouseKeys.lowStock(),
    queryFn: async () => {
      const response = await api.get<LowStockResponse>('/warehouse/low-stock');
      return response.data;
    },
  });
}

/**
 * Fetch warehouse report (combined data)
 */
export function useWarehouseReport() {
  return useQuery({
    queryKey: warehouseKeys.report(),
    queryFn: async () => {
      const response = await api.get<WarehouseReportResponse>('/reports/warehouse');
      return response.data;
    },
  });
}

/**
 * Fetch material requests with optional status filter
 */
export function useMaterialRequests(status?: string) {
  return useQuery({
    queryKey: warehouseKeys.materialRequestsByStatus(status),
    queryFn: async () => {
      const params = status ? { status } : undefined;
      const response = await api.get<MaterialRequestsResponse>('/material-requests', { params });
      return response.data;
    },
  });
}

/**
 * Approve a material request
 */
export function useApproveMaterial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (requestId: string) => {
      const response = await api.post<{ success: boolean; data: MaterialRequest }>(
        `/material-requests/${requestId}/approve`
      );
      return response.data;
    },
    onSuccess: () => {
      // Invalidate material requests queries
      queryClient.invalidateQueries({ queryKey: warehouseKeys.materialRequests() });
    },
  });
}

/**
 * Reject a material request
 */
export function useRejectMaterial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ requestId, reason }: { requestId: string; reason?: string }) => {
      const response = await api.post<{ success: boolean; data: MaterialRequest }>(
        `/material-requests/${requestId}/reject`,
        { reason }
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: warehouseKeys.materialRequests() });
    },
  });
}

/**
 * Create a delivery request (send to logistics)
 */
export function useCreateDelivery() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      projectId: string;
      items: Array<{ category: string; quantity: number }>;
      notes?: string;
    }) => {
      const response = await api.post<{ success: boolean; data: { id: string } }>('/deliveries', data);
      return response.data;
    },
    onSuccess: () => {
      // Invalidate material requests and deliveries
      queryClient.invalidateQueries({ queryKey: warehouseKeys.materialRequests() });
      queryClient.invalidateQueries({ queryKey: ['deliveries'] });
    },
  });
}
