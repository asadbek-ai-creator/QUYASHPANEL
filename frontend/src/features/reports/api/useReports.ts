import { useQuery } from '@tanstack/react-query';
import { api } from '../../../api/mockClient';

// ============================================================================
// Types
// ============================================================================

export interface ProjectReportData {
  summary: {
    totalProjects: number;
    completedProjects: number;
    inProgressProjects: number;
    avgCompletionDays: number;
    conversionRate: number;
  };
  byStatus: Array<{
    status: string;
    label: string;
    count: number;
  }>;
  timeline: Array<{
    month: string;
    created: number;
    completed: number;
  }>;
}

export interface FinancialReportData {
  summary: {
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    totalDebt: number;
    avgProjectValue: number;
  };
  revenueVsExpenses: Array<{
    month: string;
    revenue: number;
    expenses: number;
  }>;
  expensesByCategory: Array<{
    category: string;
    label: string;
    amount: number;
    percentage: number;
  }>;
  topClients: Array<{
    clientId: string;
    clientName: string;
    totalValue: number;
    projectCount: number;
  }>;
}

export interface InventoryReportData {
  summary: {
    totalCategories: number;
    totalItems: number;
    lowStockCount: number;
    totalValue: number;
  };
  stockLevels: Array<{
    category: string;
    label: string;
    currentStock: number;
    minStock: number;
    maxStock: number;
    status: 'low' | 'normal' | 'high';
  }>;
  stockMovement: Array<{
    month: string;
    incoming: number;
    outgoing: number;
  }>;
}

export interface ProjectReportsResponse {
  success: boolean;
  data: ProjectReportData;
}

export interface FinancialReportsResponse {
  success: boolean;
  data: FinancialReportData;
}

export interface InventoryReportsResponse {
  success: boolean;
  data: InventoryReportData;
}

// ============================================================================
// Query Keys
// ============================================================================

export const reportKeys = {
  all: ['reports'] as const,
  projects: (startDate?: string, endDate?: string) =>
    [...reportKeys.all, 'projects', { startDate, endDate }] as const,
  financial: (startDate?: string, endDate?: string) =>
    [...reportKeys.all, 'financial', { startDate, endDate }] as const,
  inventory: () => [...reportKeys.all, 'inventory'] as const,
};

// ============================================================================
// Mock Data Generators
// ============================================================================

function generateProjectReportData(startDate?: string, endDate?: string): ProjectReportData {
  return {
    summary: {
      totalProjects: 47,
      completedProjects: 23,
      inProgressProjects: 18,
      avgCompletionDays: 32,
      conversionRate: 78,
    },
    byStatus: [
      { status: 'created', label: 'New Leads', count: 6 },
      { status: 'in_processing', label: 'In Processing', count: 8 },
      { status: 'contract_signed', label: 'Contract Signed', count: 5 },
      { status: 'preparation', label: 'Preparation', count: 4 },
      { status: 'in_process', label: 'Installation', count: 6 },
      { status: 'installed', label: 'Installed', count: 3 },
      { status: 'completed', label: 'Completed', count: 23 },
    ],
    timeline: [
      { month: 'Sep', created: 8, completed: 5 },
      { month: 'Oct', created: 12, completed: 7 },
      { month: 'Nov', created: 10, completed: 6 },
      { month: 'Dec', created: 6, completed: 4 },
      { month: 'Jan', created: 14, completed: 8 },
      { month: 'Feb', created: 9, completed: 5 },
    ],
  };
}

function generateFinancialReportData(startDate?: string, endDate?: string): FinancialReportData {
  return {
    summary: {
      totalRevenue: 2850000000, // UZS
      totalExpenses: 1420000000,
      netProfit: 1430000000,
      totalDebt: 380000000,
      avgProjectValue: 60638297,
    },
    revenueVsExpenses: [
      { month: 'Sep', revenue: 380000000, expenses: 190000000 },
      { month: 'Oct', revenue: 520000000, expenses: 260000000 },
      { month: 'Nov', revenue: 450000000, expenses: 225000000 },
      { month: 'Dec', revenue: 320000000, expenses: 180000000 },
      { month: 'Jan', revenue: 680000000, expenses: 340000000 },
      { month: 'Feb', revenue: 500000000, expenses: 225000000 },
    ],
    expensesByCategory: [
      { category: 'materials', label: 'Materials', amount: 680000000, percentage: 47.9 },
      { category: 'labor', label: 'Labor', amount: 380000000, percentage: 26.8 },
      { category: 'transport', label: 'Transport', amount: 180000000, percentage: 12.7 },
      { category: 'tools', label: 'Tools & Equipment', amount: 110000000, percentage: 7.7 },
      { category: 'other', label: 'Other', amount: 70000000, percentage: 4.9 },
    ],
    topClients: [
      { clientId: 'cli_001', clientName: 'Grand Samarkand Hotel', totalValue: 450000000, projectCount: 2 },
      { clientId: 'cli_002', clientName: 'Tashkent Business Center', totalValue: 380000000, projectCount: 1 },
      { clientId: 'cli_003', clientName: 'Fergana Textile Factory', totalValue: 320000000, projectCount: 1 },
      { clientId: 'cli_004', clientName: 'Bukhara Development LLC', totalValue: 280000000, projectCount: 3 },
    ],
  };
}

function generateInventoryReportData(): InventoryReportData {
  return {
    summary: {
      totalCategories: 8,
      totalItems: 1247,
      lowStockCount: 3,
      totalValue: 125000, // USD
    },
    stockLevels: [
      { category: 'solar_panels', label: 'Solar Panels', currentStock: 245, minStock: 50, maxStock: 500, status: 'normal' },
      { category: 'inverters', label: 'Inverters', currentStock: 38, minStock: 20, maxStock: 100, status: 'normal' },
      { category: 'batteries', label: 'Batteries', currentStock: 12, minStock: 15, maxStock: 80, status: 'low' },
      { category: 'mounting_rails', label: 'Mounting Rails', currentStock: 520, minStock: 100, maxStock: 800, status: 'normal' },
      { category: 'cables', label: 'Cables (m)', currentStock: 2800, minStock: 500, maxStock: 5000, status: 'normal' },
      { category: 'connectors', label: 'Connectors', currentStock: 180, minStock: 200, maxStock: 1000, status: 'low' },
      { category: 'tools', label: 'Tools', currentStock: 45, minStock: 30, maxStock: 100, status: 'normal' },
      { category: 'safety', label: 'Safety Equipment', currentStock: 22, minStock: 25, maxStock: 80, status: 'low' },
    ],
    stockMovement: [
      { month: 'Sep', incoming: 150, outgoing: 120 },
      { month: 'Oct', incoming: 280, outgoing: 200 },
      { month: 'Nov', incoming: 180, outgoing: 220 },
      { month: 'Dec', incoming: 100, outgoing: 90 },
      { month: 'Jan', incoming: 350, outgoing: 280 },
      { month: 'Feb', incoming: 200, outgoing: 180 },
    ],
  };
}

// ============================================================================
// Hooks
// ============================================================================

/**
 * Fetch project reports with optional date range
 */
export function useProjectReports(startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: reportKeys.projects(startDate, endDate),
    queryFn: async () => {
      // Try API first, fall back to mock data
      try {
        const params: Record<string, string> = {};
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const response = await api.get<ProjectReportsResponse>('/reports/projects', { params });
        return response.data;
      } catch {
        // Return mock data if API fails
        return {
          success: true,
          data: generateProjectReportData(startDate, endDate),
        };
      }
    },
  });
}

/**
 * Fetch financial reports with optional date range
 */
export function useFinancialReports(startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: reportKeys.financial(startDate, endDate),
    queryFn: async () => {
      try {
        const params: Record<string, string> = {};
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        const response = await api.get<FinancialReportsResponse>('/reports/financial', { params });
        return response.data;
      } catch {
        return {
          success: true,
          data: generateFinancialReportData(startDate, endDate),
        };
      }
    },
  });
}

/**
 * Fetch inventory/warehouse reports
 */
export function useInventoryReports() {
  return useQuery({
    queryKey: reportKeys.inventory(),
    queryFn: async () => {
      try {
        const response = await api.get<InventoryReportsResponse>('/reports/warehouse');
        return response.data;
      } catch {
        return {
          success: true,
          data: generateInventoryReportData(),
        };
      }
    },
  });
}
