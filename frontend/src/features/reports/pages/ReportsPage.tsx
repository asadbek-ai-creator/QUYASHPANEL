import { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Package,
  Calendar,
  Loader2,
  AlertCircle,
  Users,
  Clock,
  DollarSign,
  PieChart as PieChartIcon,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import { format, subMonths } from 'date-fns';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAuthStore } from '../../../store/authStore';
import { useProjectReports, useFinancialReports, useInventoryReports } from '../api/useReports';
import { cn } from '../../../lib/utils';

// ============================================================================
// Types & Constants
// ============================================================================

type TabType = 'projects' | 'financials' | 'inventory';

const TABS: { key: TabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'projects', label: 'Projects', icon: BarChart3 },
  { key: 'financials', label: 'Financials', icon: TrendingUp },
  { key: 'inventory', label: 'Inventory', icon: Package },
];

// Allowed roles for reports
const ALLOWED_ROLES = ['founder', 'director', 'accounting'];

// Chart colors
const COLORS = {
  primary: '#3b82f6',
  secondary: '#10b981',
  tertiary: '#f59e0b',
  danger: '#ef4444',
  purple: '#8b5cf6',
  pink: '#ec4899',
  cyan: '#06b6d4',
  gray: '#6b7280',
};

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

// Format UZS currency
const formatUZS = (amount: number) => {
  if (amount >= 1000000000) {
    return `${(amount / 1000000000).toFixed(1)}B UZS`;
  }
  if (amount >= 1000000) {
    return `${(amount / 1000000).toFixed(1)}M UZS`;
  }
  return `${amount.toLocaleString()} UZS`;
};

// ============================================================================
// Data Transformation Utilities
// ============================================================================

/**
 * Safely convert data to array format for charts
 * Handles both array and object formats
 */
function toChartArray<T>(data: T[] | Record<string, unknown> | null | undefined): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;

  // Convert object to array: { created: 2, completed: 3 } => [{ name: 'created', value: 2 }, ...]
  return Object.entries(data).map(([name, value]) => ({
    name,
    label: name.charAt(0).toUpperCase() + name.slice(1).replace(/_/g, ' '),
    value: typeof value === 'number' ? value : 0,
    count: typeof value === 'number' ? value : 0,
    amount: typeof value === 'number' ? value : 0,
  })) as T[];
}

/**
 * Transform byStatus data to chart format
 */
function transformByStatus(data: unknown): Array<{ label: string; count: number }> {
  if (!data) return [];

  if (Array.isArray(data)) {
    return data.map((item) => ({
      label: item.label || item.name || item.status || 'Unknown',
      count: item.count || item.value || 0,
    }));
  }

  // Object format: { created: 2, completed: 3 }
  if (typeof data === 'object') {
    return Object.entries(data as Record<string, number>).map(([key, value]) => ({
      label: key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' '),
      count: typeof value === 'number' ? value : 0,
    }));
  }

  return [];
}

/**
 * Transform timeline data to chart format
 */
function transformTimeline(data: unknown): Array<{ month: string; created: number; completed: number }> {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return [];
}

/**
 * Transform expenses by category to chart format
 */
function transformExpensesByCategory(data: unknown): Array<{ label: string; amount: number; percentage: number; category: string }> {
  if (!data) return [];

  if (Array.isArray(data)) {
    return data.map((item) => ({
      label: item.label || item.name || item.category || 'Unknown',
      amount: item.amount || item.value || 0,
      percentage: item.percentage || 0,
      category: item.category || item.name || 'unknown',
    }));
  }

  // Object format: { materials: 680000000, labor: 380000000 }
  if (typeof data === 'object') {
    const entries = Object.entries(data as Record<string, number>);
    const total = entries.reduce((sum, [, value]) => sum + (typeof value === 'number' ? value : 0), 0);

    return entries.map(([key, value]) => ({
      label: key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' '),
      amount: typeof value === 'number' ? value : 0,
      percentage: total > 0 ? Math.round((typeof value === 'number' ? value : 0) / total * 100) : 0,
      category: key,
    }));
  }

  return [];
}

/**
 * Transform revenue vs expenses timeline
 */
function transformRevenueExpenses(data: unknown): Array<{ month: string; revenue: number; expenses: number }> {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return [];
}

/**
 * Transform stock levels data
 */
function transformStockLevels(data: unknown): Array<{ label: string; currentStock: number; minStock: number; maxStock: number; status: string; category: string }> {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return [];
}

/**
 * Transform stock movement data
 */
function transformStockMovement(data: unknown): Array<{ month: string; incoming: number; outgoing: number }> {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  return [];
}

/**
 * No Data placeholder component
 */
function NoDataPlaceholder({ message = 'No data available' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-[300px] text-gray-400">
      <BarChart3 className="h-12 w-12 mb-2" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('projects');
  const [startDate, setStartDate] = useState(() =>
    format(subMonths(new Date(), 6), 'yyyy-MM-dd')
  );
  const [endDate, setEndDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));

  const role = useAuthStore((state) => state.role);
  const hasAccess = ALLOWED_ROLES.includes(role || '');

  // Access denied view
  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <AlertCircle className="h-16 w-16 text-red-400 mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
        <p className="text-gray-500">
          You don't have permission to view reports.
          <br />
          This page is only accessible to Management.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header with Date Range */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">
            Business intelligence dashboard for management
          </p>
        </div>

        {/* Date Range Picker */}
        <div className="flex items-center gap-3 bg-white p-3 rounded-lg shadow border border-gray-200">
          <Calendar className="h-5 w-5 text-gray-400" />
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className={cn(
                'px-3 py-1.5 border border-gray-300 rounded-md text-sm',
                'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
              )}
            />
            <span className="text-gray-500">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className={cn(
                'px-3 py-1.5 border border-gray-300 rounded-md text-sm',
                'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
              )}
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-4 -mb-px">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
                  activeTab === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'projects' && (
        <ProjectsTab startDate={startDate} endDate={endDate} />
      )}
      {activeTab === 'financials' && (
        <FinancialsTab startDate={startDate} endDate={endDate} />
      )}
      {activeTab === 'inventory' && <InventoryTab />}
    </div>
  );
}

// ============================================================================
// Projects Tab
// ============================================================================

function ProjectsTab({ startDate, endDate }: { startDate: string; endDate: string }) {
  const { data, isLoading, error } = useProjectReports(startDate, endDate);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !data?.data) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
        <p className="text-red-600">Failed to load project reports</p>
      </div>
    );
  }

  const { summary, byStatus, timeline } = data.data;

  // Transform data to ensure arrays for charts
  const statusChartData = transformByStatus(byStatus);
  const timelineChartData = transformTimeline(timeline);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Total Projects"
          value={summary?.totalProjects ?? 0}
          icon={Layers}
          color="blue"
        />
        <KPICard
          label="Completed"
          value={summary?.completedProjects ?? 0}
          icon={CheckCircle2}
          color="green"
          trend={+12}
        />
        <KPICard
          label="Avg. Completion Time"
          value={`${summary?.avgCompletionDays ?? 0} days`}
          icon={Clock}
          color="purple"
          isText
        />
        <KPICard
          label="Conversion Rate"
          value={`${summary?.conversionRate ?? 0}%`}
          icon={TrendingUp}
          color="cyan"
          isText
          trend={+5}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Projects by Status - Bar Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Projects by Status</h3>
          {statusChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={statusChartData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="label" type="category" width={100} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill={COLORS.primary} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <NoDataPlaceholder message="No project status data" />
          )}
        </div>

        {/* Projects Timeline - Area Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Projects Created vs Completed
          </h3>
          {timelineChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={timelineChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke={COLORS.primary}
                  fill={COLORS.primary}
                  fillOpacity={0.3}
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke={COLORS.secondary}
                  fill={COLORS.secondary}
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <NoDataPlaceholder message="No timeline data" />
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Financials Tab
// ============================================================================

function FinancialsTab({ startDate, endDate }: { startDate: string; endDate: string }) {
  const { data, isLoading, error } = useFinancialReports(startDate, endDate);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !data?.data) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
        <p className="text-red-600">Failed to load financial reports</p>
      </div>
    );
  }

  const { summary, revenueVsExpenses, expensesByCategory, topClients } = data.data;

  // Transform data to ensure arrays for charts
  const revenueExpensesChartData = transformRevenueExpenses(revenueVsExpenses);
  const expensesCategoryChartData = transformExpensesByCategory(expensesByCategory);
  const topClientsData = Array.isArray(topClients) ? topClients : [];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Total Revenue"
          value={formatUZS(summary?.totalRevenue ?? 0)}
          icon={DollarSign}
          color="green"
          isText
          trend={+18}
        />
        <KPICard
          label="Total Expenses"
          value={formatUZS(summary?.totalExpenses ?? 0)}
          icon={ArrowDownRight}
          color="red"
          isText
        />
        <KPICard
          label="Net Profit"
          value={formatUZS(summary?.netProfit ?? 0)}
          icon={TrendingUp}
          color="blue"
          isText
          trend={+22}
        />
        <KPICard
          label="Total Debt"
          value={formatUZS(summary?.totalDebt ?? 0)}
          icon={AlertTriangle}
          color="yellow"
          isText
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue vs Expenses - Area Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue vs Expenses</h3>
          {revenueExpensesChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={revenueExpensesChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(value) => `${(value / 1000000).toFixed(0)}M`} />
                <Tooltip
                  formatter={(value: number) => formatUZS(value)}
                  labelStyle={{ color: '#374151' }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke={COLORS.secondary}
                  fill={COLORS.secondary}
                  fillOpacity={0.3}
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke={COLORS.danger}
                  fill={COLORS.danger}
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <NoDataPlaceholder message="No revenue/expenses data" />
          )}
        </div>

        {/* Expenses by Category - Pie Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Expenses by Category</h3>
          {expensesCategoryChartData.length > 0 ? (
            <div className="flex flex-col lg:flex-row items-center gap-4">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={expensesCategoryChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="amount"
                    nameKey="label"
                  >
                    {expensesCategoryChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatUZS(value)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-2 min-w-[150px]">
                {expensesCategoryChartData.map((item, index) => (
                  <div key={item.category} className="flex items-center gap-2 text-sm">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                    />
                    <span className="text-gray-600">{item.label}</span>
                    <span className="ml-auto font-medium">{item.percentage}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <NoDataPlaceholder message="No expense category data" />
          )}
        </div>
      </div>

      {/* Top Clients Table */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Clients by Revenue</h3>
        {topClientsData.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Client
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Projects
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Total Value
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {topClientsData.map((client, index) => (
                  <tr key={client.clientId} className={index % 2 === 0 ? 'bg-gray-50' : ''}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-gray-400" />
                        <span className="font-medium text-gray-900">{client.clientName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600">{client.projectCount}</td>
                    <td className="px-4 py-3 text-right font-semibold text-green-600">
                      {formatUZS(client.totalValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <NoDataPlaceholder message="No client data available" />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Inventory Tab
// ============================================================================

function InventoryTab() {
  const { data, isLoading, error } = useInventoryReports();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !data?.data) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
        <p className="text-red-600">Failed to load inventory reports</p>
      </div>
    );
  }

  const { summary, stockLevels, stockMovement } = data.data;

  // Transform data to ensure arrays for charts
  const stockLevelsChartData = transformStockLevels(stockLevels);
  const stockMovementChartData = transformStockMovement(stockMovement);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Total Categories"
          value={summary?.totalCategories ?? 0}
          icon={Layers}
          color="blue"
        />
        <KPICard
          label="Total Items"
          value={(summary?.totalItems ?? 0).toLocaleString()}
          icon={Package}
          color="purple"
          isText
        />
        <KPICard
          label="Low Stock Alerts"
          value={summary?.lowStockCount ?? 0}
          icon={AlertTriangle}
          color="red"
        />
        <KPICard
          label="Inventory Value"
          value={`$${(summary?.totalValue ?? 0).toLocaleString()}`}
          icon={DollarSign}
          color="green"
          isText
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stock Levels - Bar Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock Levels by Category</h3>
          {stockLevelsChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stockLevelsChartData} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="label" type="category" width={120} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="currentStock" name="Current" fill={COLORS.primary} radius={[0, 4, 4, 0]} />
                <Bar dataKey="minStock" name="Min Level" fill={COLORS.danger} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <NoDataPlaceholder message="No stock level data" />
          )}
        </div>

        {/* Stock Movement - Area Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock Movement</h3>
          {stockMovementChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={stockMovementChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="incoming"
                  name="Incoming"
                  stroke={COLORS.secondary}
                  fill={COLORS.secondary}
                  fillOpacity={0.3}
                />
                <Area
                  type="monotone"
                  dataKey="outgoing"
                  name="Outgoing"
                  stroke={COLORS.tertiary}
                  fill={COLORS.tertiary}
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <NoDataPlaceholder message="No stock movement data" />
          )}
        </div>
      </div>

      {/* Stock Status Table */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock Status Overview</h3>
        {stockLevelsChartData.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Category
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Current
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Min
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    Max
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {stockLevelsChartData.map((item, index) => (
                  <tr key={item.category} className={index % 2 === 0 ? 'bg-gray-50' : ''}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-gray-400" />
                        <span className="font-medium text-gray-900">{item.label}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">
                      {item.currentStock.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600">
                      {item.minStock.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right text-gray-600">
                      {item.maxStock.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StockStatusBadge status={item.status as 'low' | 'normal' | 'high'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <NoDataPlaceholder message="No inventory data available" />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Shared Components
// ============================================================================

function KPICard({
  label,
  value,
  icon: Icon,
  color,
  isText = false,
  trend,
}: {
  label: string;
  value: number | string;
  icon: React.ComponentType<{ className?: string }>;
  color: 'blue' | 'green' | 'purple' | 'yellow' | 'red' | 'cyan';
  isText?: boolean;
  trend?: number;
}) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    red: 'bg-red-50 text-red-600',
    cyan: 'bg-cyan-50 text-cyan-600',
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex items-start justify-between">
        <div className={cn('p-2 rounded-lg', colorClasses[color])}>
          <Icon className="h-5 w-5" />
        </div>
        {trend !== undefined && (
          <div
            className={cn(
              'flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded',
              trend > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            )}
          >
            {trend > 0 ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {Math.abs(trend)}%
          </div>
        )}
      </div>
      <div className="mt-3">
        <p className="text-sm text-gray-500">{label}</p>
        <p className={cn('font-bold text-gray-900', isText ? 'text-xl' : 'text-2xl')}>{value}</p>
      </div>
    </div>
  );
}

function StockStatusBadge({ status }: { status: 'low' | 'normal' | 'high' }) {
  const config = {
    low: { label: 'Low Stock', bgColor: 'bg-red-100', color: 'text-red-700' },
    normal: { label: 'Normal', bgColor: 'bg-green-100', color: 'text-green-700' },
    high: { label: 'Overstocked', bgColor: 'bg-yellow-100', color: 'text-yellow-700' },
  };

  const { label, bgColor, color } = config[status];

  return (
    <span className={cn('inline-flex px-2 py-1 rounded-full text-xs font-medium', bgColor, color)}>
      {label}
    </span>
  );
}
