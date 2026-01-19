import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../api/mockClient';
import type { SupplyOrdersResponse, SupplyOrderResponse } from '../../../types/supplyOrder';

// Query keys
export const supplyOrderKeys = {
  all: ['supply-orders'] as const,
  lists: () => [...supplyOrderKeys.all, 'list'] as const,
  list: (filters: { status?: string }) => [...supplyOrderKeys.lists(), filters] as const,
  details: () => [...supplyOrderKeys.all, 'detail'] as const,
  detail: (id: string) => [...supplyOrderKeys.details(), id] as const,
};

/**
 * Fetch all supply orders with optional status filter
 */
export function useSupplyOrders(status?: string) {
  return useQuery({
    queryKey: supplyOrderKeys.list({ status }),
    queryFn: async () => {
      const params = status ? { status } : undefined;
      const response = await api.get<SupplyOrdersResponse>('/supply-orders', { params });
      return response.data;
    },
  });
}

/**
 * Fetch a single supply order by ID
 */
export function useSupplyOrder(id: string) {
  return useQuery({
    queryKey: supplyOrderKeys.detail(id),
    queryFn: async () => {
      const response = await api.get<SupplyOrderResponse>(`/supply-orders/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
}

/**
 * Mark advance payment (30%) as paid
 */
export function usePayAdvance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string) => {
      console.log('[usePayAdvance] Calling pay-advance for order:', orderId);
      const response = await api.post<SupplyOrderResponse>(`/supply-orders/${orderId}/pay-advance`);
      console.log('[usePayAdvance] Response:', response.data);
      return response.data;
    },
    onSuccess: (data, orderId) => {
      console.log('[usePayAdvance] Success, invalidating queries for order:', orderId);
      // Invalidate all supply order queries to refresh the list
      queryClient.invalidateQueries({ queryKey: supplyOrderKeys.all });
      queryClient.invalidateQueries({ queryKey: supplyOrderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: supplyOrderKeys.detail(orderId) });
    },
    onError: (error) => {
      console.error('[usePayAdvance] Error:', error);
    },
  });
}

/**
 * Mark final payment (70%) as paid
 */
export function usePayFinal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string) => {
      console.log('[usePayFinal] Calling pay-final for order:', orderId);
      const response = await api.post<SupplyOrderResponse>(`/supply-orders/${orderId}/pay-final`);
      console.log('[usePayFinal] Response:', response.data);
      return response.data;
    },
    onSuccess: (data, orderId) => {
      console.log('[usePayFinal] Success, invalidating queries for order:', orderId);
      // Invalidate all supply order queries to refresh the list
      queryClient.invalidateQueries({ queryKey: supplyOrderKeys.all });
      queryClient.invalidateQueries({ queryKey: supplyOrderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: supplyOrderKeys.detail(orderId) });
    },
    onError: (error) => {
      console.error('[usePayFinal] Error:', error);
    },
  });
}

/**
 * Update tracking status
 */
export function useUpdateTracking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ orderId, step }: { orderId: string; step: string }) => {
      const response = await api.post<SupplyOrderResponse>(`/supply-orders/${orderId}/tracking`, {
        step,
      });
      return response.data;
    },
    onSuccess: (_, { orderId }) => {
      queryClient.invalidateQueries({ queryKey: supplyOrderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: supplyOrderKeys.detail(orderId) });
    },
  });
}
