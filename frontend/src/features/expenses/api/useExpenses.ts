import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../api/mockClient';
import type { ExpensesResponse, ExpenseResponse } from '../../../types/expense';

// Types
export interface CashBalance {
  currentBalance: number;
  totalIncome: number;
  totalExpenses: number;
  pendingPayments: number;
  lastUpdated: string;
}

interface CashBalanceResponse {
  success: boolean;
  data: CashBalance;
}

// Query keys
export const expenseKeys = {
  all: ['expenses'] as const,
  lists: () => [...expenseKeys.all, 'list'] as const,
  list: (filters: { status?: string }) => [...expenseKeys.lists(), filters] as const,
  details: () => [...expenseKeys.all, 'detail'] as const,
  detail: (id: string) => [...expenseKeys.details(), id] as const,
  cashBalance: () => ['cash', 'balance'] as const,
};

/**
 * Fetch all expenses with optional status filter
 */
export function useExpenses(status?: string) {
  return useQuery({
    queryKey: expenseKeys.list({ status }),
    queryFn: async () => {
      const params = status ? { status } : undefined;
      const response = await api.get<ExpensesResponse>('/expenses', { params });
      return response.data;
    },
  });
}

/**
 * Fetch a single expense by ID
 */
export function useExpense(id: string) {
  return useQuery({
    queryKey: expenseKeys.detail(id),
    queryFn: async () => {
      const response = await api.get<ExpenseResponse>(`/expenses/${id}`);
      return response.data;
    },
    enabled: !!id,
  });
}

/**
 * Approve an expense request
 */
export function useApproveExpense() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (expenseId: string) => {
      const response = await api.post<ExpenseResponse>(`/expenses/${expenseId}/approve`);
      return response.data;
    },
    onSuccess: (_, expenseId) => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.detail(expenseId) });
    },
  });
}

/**
 * Reject an expense request
 */
export function useRejectExpense() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ expenseId, reason }: { expenseId: string; reason: string }) => {
      const response = await api.post<ExpenseResponse>(`/expenses/${expenseId}/reject`, {
        reason,
      });
      return response.data;
    },
    onSuccess: (_, { expenseId }) => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.detail(expenseId) });
    },
  });
}

/**
 * Issue cash for an approved expense
 */
export function useIssueCash() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (expenseId: string) => {
      const response = await api.post<ExpenseResponse>(`/expenses/${expenseId}/issue-cash`);
      return response.data;
    },
    onSuccess: (_, expenseId) => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.detail(expenseId) });
    },
  });
}

/**
 * Submit proof for an expense
 */
export function useSubmitProof() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      expenseId,
      proofUrl,
      proofType,
    }: {
      expenseId: string;
      proofUrl: string;
      proofType: string;
    }) => {
      const response = await api.post<ExpenseResponse>(`/expenses/${expenseId}/proof`, {
        proofUrl,
        proofType,
      });
      return response.data;
    },
    onSuccess: (_, { expenseId }) => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.detail(expenseId) });
    },
  });
}

/**
 * Verify proof and close expense
 */
export function useVerifyProof() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (expenseId: string) => {
      console.log('[useVerifyProof] Verifying proof for expense:', expenseId);
      const response = await api.post<ExpenseResponse>(`/expenses/${expenseId}/verify-proof`);
      console.log('[useVerifyProof] Response:', response.data);
      return response.data;
    },
    onSuccess: (_, expenseId) => {
      console.log('[useVerifyProof] Success, invalidating queries');
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.detail(expenseId) });
      queryClient.invalidateQueries({ queryKey: expenseKeys.cashBalance() });
    },
  });
}

/**
 * Reject proof (requires re-upload)
 */
export function useRejectProof() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ expenseId, reason }: { expenseId: string; reason: string }) => {
      console.log('[useRejectProof] Rejecting proof for expense:', expenseId);
      const response = await api.post<ExpenseResponse>(`/expenses/${expenseId}/reject-proof`, {
        reason,
      });
      console.log('[useRejectProof] Response:', response.data);
      return response.data;
    },
    onSuccess: (_, { expenseId }) => {
      console.log('[useRejectProof] Success, invalidating queries');
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.detail(expenseId) });
    },
  });
}

/**
 * Fetch cash balance for cashier dashboard
 */
export function useCashBalance() {
  return useQuery({
    queryKey: expenseKeys.cashBalance(),
    queryFn: async () => {
      const response = await api.get<CashBalanceResponse>('/cash/balance');
      return response.data;
    },
  });
}

// Types for creating expense
export interface CreateExpenseData {
  amount: number;
  category: string;
  description: string;
  expenseType: string;
  projectId?: string;
}

/**
 * Create a new expense request
 */
export function useCreateExpense() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateExpenseData) => {
      console.log('[useCreateExpense] Creating expense:', data);
      const response = await api.post<ExpenseResponse>('/expenses', data);
      console.log('[useCreateExpense] Response:', response.data);
      return response.data;
    },
    onSuccess: () => {
      console.log('[useCreateExpense] Success, invalidating queries');
      queryClient.invalidateQueries({ queryKey: expenseKeys.all });
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.cashBalance() });
    },
    onError: (error) => {
      console.error('[useCreateExpense] Error:', error);
    },
  });
}
