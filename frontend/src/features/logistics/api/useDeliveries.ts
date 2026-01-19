import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../api/mockClient';
import type { DeliveriesResponse, DeliveryResponse, DeliveryStatus } from '../../../types/delivery';

// Query keys
export const deliveryKeys = {
  all: ['deliveries'] as const,
  lists: () => [...deliveryKeys.all, 'list'] as const,
  list: (filters: { status?: string }) => [...deliveryKeys.lists(), filters] as const,
  details: () => [...deliveryKeys.all, 'detail'] as const,
  detail: (id: string) => [...deliveryKeys.details(), id] as const,
};

/**
 * Fetch all deliveries with optional status filter
 */
export function useDeliveries(status?: string) {
  return useQuery({
    queryKey: deliveryKeys.list({ status }),
    queryFn: async () => {
      const params = status ? { status } : undefined;
      const response = await api.get<DeliveriesResponse>('/deliveries', { params });
      return response.data;
    },
  });
}

/**
 * Fetch a single delivery by ID
 */
export function useDelivery(id: string) {
  return useQuery({
    queryKey: deliveryKeys.detail(id),
    queryFn: async () => {
      const response = await api.get<DeliveryResponse>(`/deliveries/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
}

/**
 * Mark delivery as GOT (picked up from warehouse)
 * Driver confirms they have received the items
 */
export function useMarkGot() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (deliveryId: string) => {
      console.log('[useMarkGot] Calling API for delivery:', deliveryId);
      const response = await api.post<DeliveryResponse>(`/deliveries/${deliveryId}/got`);
      console.log('[useMarkGot] API response:', response.data);
      return response.data;
    },
    onSuccess: (data, deliveryId) => {
      console.log('[useMarkGot] Success! Invalidating queries for:', deliveryId);
      // Invalidate ALL delivery queries to ensure UI refresh
      queryClient.invalidateQueries({ queryKey: deliveryKeys.all });
    },
  });
}

/**
 * Mark delivery as GAVE (delivered to project site)
 * Driver confirms they have handed over the items
 */
export function useMarkGave() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (deliveryId: string) => {
      console.log('[useMarkGave] Calling API for delivery:', deliveryId);
      const response = await api.post<DeliveryResponse>(`/deliveries/${deliveryId}/gave`);
      console.log('[useMarkGave] API response:', response.data);
      return response.data;
    },
    onSuccess: (data, deliveryId) => {
      console.log('[useMarkGave] Success! Invalidating queries for:', deliveryId);
      // Invalidate ALL delivery queries to ensure UI refresh
      queryClient.invalidateQueries({ queryKey: deliveryKeys.all });
    },
  });
}

/**
 * Confirm delivery received (by brigadier at project site)
 */
export function useConfirmDelivery() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (deliveryId: string) => {
      console.log('[useConfirmDelivery] Calling API for delivery:', deliveryId);
      const response = await api.post<DeliveryResponse>(`/deliveries/${deliveryId}/confirm`);
      console.log('[useConfirmDelivery] API response:', response.data);
      return response.data;
    },
    onSuccess: (data, deliveryId) => {
      console.log('[useConfirmDelivery] Success! Invalidating queries for:', deliveryId);
      // Invalidate ALL delivery queries to ensure UI refresh
      queryClient.invalidateQueries({ queryKey: deliveryKeys.all });
    },
  });
}

/**
 * Assign delivery to a driver
 */
export function useAssignDelivery() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ deliveryId, driverId }: { deliveryId: string; driverId: string }) => {
      const response = await api.post<DeliveryResponse>(`/deliveries/${deliveryId}/assign`, {
        driverId,
      });
      return response.data;
    },
    onSuccess: (_, { deliveryId }) => {
      queryClient.invalidateQueries({ queryKey: deliveryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: deliveryKeys.detail(deliveryId) });
    },
  });
}
