import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { api } from '../api/mockClient';
import { cn } from '../lib/utils';
import { AlertTriangle, Package, Truck, DollarSign, Clock } from 'lucide-react';

// Types for dashboard data
interface ProjectSummary {
  id: string;
  projectNumber: string;
  name: string;
  currentStatus: string;
  client: { name: string };
  contract?: {
    amount: number;
    paymentStatus: string;
    totalReceived?: number;
  };
}

interface Alert {
  id: string;
  type: string;
  message: string;
  severity: 'high' | 'medium' | 'low';
  relatedProjectId?: string;
  createdAt: string;
}

interface OverduePayment {
  id: string;
  projectId: string;
  amount: number;
  totalDebt: number;
  project: {
    id: string;
    name: string;
    projectNumber: string;
    currentStatus: string;
  };
}

// Founder dashboard data
interface FounderDashboardData {
  totalProjects: number;
  projectsByStatus: Record<string, number>;
  activeProjects: number;
  completedProjects: number;
  blockedProjects: number;
  totalContractValue: number;
  totalReceived: number;
  totalDebt: number;
  alerts?: Alert[];
  recentProjects?: ProjectSummary[];
  overduePayments?: OverduePayment[];
  waitingProjects?: number;
}

// Sales dashboard data
interface SalesDashboardData {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  totalContractValue: number;
  totalReceived: number;
  totalDebt: number;
  myProjects: ProjectSummary[];
  myStats: {
    totalProjects: number;
    contractSigned: number;
    totalValue: number;
  };
}

// Warehouse dashboard data
interface LowStockItem {
  id: string;
  category: string;
  quantity: number;
  remainingQty: number;
  batch: {
    batchNumber: string;
    status: string;
  };
}

interface BatchItem {
  id: string;
  category: string;
  quantity: number;
  remainingQty: number;
}

interface RecentBatch {
  id: string;
  batchNumber: string;
  status: string;
  arrivalFactDate?: string;
  arrivalPlanDate?: string;
  items: BatchItem[];
}

interface WarehouseDashboardData {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  pendingMaterials: number;
  lowStockItems: LowStockItem[];
  recentBatches: RecentBatch[];
}

// Logistics dashboard data
interface DeliveryItem {
  category: string;
  quantity: number;
}

interface Delivery {
  id: string;
  status: string;
  createdAt: string;
  project: {
    name: string;
    projectNumber: string;
  };
  items: DeliveryItem[];
}

interface SupplyOrderTracking {
  id: string;
  stage: string;
  stageDate: string;
}

interface SupplyOrderInTransit {
  id: string;
  orderNumber: string;
  status: string;
  totalCost: number;
  currency: string;
  tracking: SupplyOrderTracking[];
}

interface LogisticsDashboardData {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  pendingDeliveries: number;
  myDeliveries: Delivery[];
  supplyOrdersInTransit: SupplyOrderInTransit[];
}

// Cash/Accounting dashboard data
interface OverdueProof {
  id: string;
  amount: number;
  description: string;
  status: string;
  proofDeadline: string;
  project: { name: string };
  requester: { firstName: string; lastName: string };
}

interface CashDashboardData {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  totalContractValue: number;
  totalReceived: number;
  totalDebt: number;
  pendingExpenses: number;
  overdueProofs: OverdueProof[];
  pendingCashOperations: number;
}

type DashboardData = FounderDashboardData | SalesDashboardData | WarehouseDashboardData | LogisticsDashboardData | CashDashboardData;

interface ApiResponse {
  success: boolean;
  data: DashboardData;
}

export function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const role = useAuthStore((state) => state.role);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        setLoading(true);
        // Pass role as query param to get role-specific data
        // Map accounting role to cash for API (they share the same dashboard data)
        const apiRole = role === 'accounting' ? 'cash' : role;
        const response = await api.get<ApiResponse>('/dashboard', {
          params: { role: apiRole || 'founder' },
        });
        setDashboardData(response.data.data);
        setError(null);
      } catch (err) {
        setError('Failed to load dashboard data');
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, [role]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 text-red-700 p-4 rounded-lg">
        {error}
      </div>
    );
  }

  // Render role-specific dashboards
  if (role === 'sales' && dashboardData && 'myStats' in dashboardData) {
    return <SalesDashboard data={dashboardData} user={user} />;
  }

  if (role === 'warehouse' && dashboardData && 'lowStockItems' in dashboardData) {
    return <WarehouseDashboard data={dashboardData} user={user} />;
  }

  if (role === 'logistics' && dashboardData && 'myDeliveries' in dashboardData) {
    return <LogisticsDashboard data={dashboardData} user={user} />;
  }

  if ((role === 'cash' || role === 'accounting') && dashboardData && 'pendingExpenses' in dashboardData) {
    return <CashDashboard data={dashboardData} user={user} role={role} />;
  }

  // Render Founder/Director Dashboard (default)
  return <FounderDashboard data={dashboardData as FounderDashboardData} user={user} />;
}

// ============================================================================
// Sales Dashboard Component
// ============================================================================
function SalesDashboard({
  data,
  user
}: {
  data: SalesDashboardData;
  user: ReturnType<typeof useAuthStore>['user'];
}) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('uz-UZ').format(amount) + ' UZS';
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Performance</h1>

      {/* My Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <StatCard
          title="Total Projects"
          value={String(data.myStats.totalProjects)}
          color="blue"
        />
        <StatCard
          title="Contracts Signed"
          value={String(data.myStats.contractSigned)}
          color="green"
        />
        <StatCard
          title="Total Value"
          value={formatCurrency(data.myStats.totalValue)}
          color="yellow"
          isLarge
        />
      </div>

      {/* My Active Projects Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">My Active Projects</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Project
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contract Value
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Received
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {data.myProjects.map((project) => (
                <tr key={project.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {project.projectNumber}
                      </div>
                      <div className="text-sm text-gray-500">{project.name}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {project.client.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <StatusBadge status={project.currentStatus} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {project.contract ? formatCurrency(project.contract.amount) : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {project.contract?.totalReceived
                      ? formatCurrency(project.contract.totalReceived)
                      : '-'}
                  </td>
                </tr>
              ))}
              {data.myProjects.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                    No active projects
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <QuickInfo user={user} />
    </div>
  );
}

// ============================================================================
// Warehouse Dashboard Component
// ============================================================================
function WarehouseDashboard({
  data,
  user
}: {
  data: WarehouseDashboardData;
  user: ReturnType<typeof useAuthStore>['user'];
}) {
  const formatCategory = (category: string) => {
    return category
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Warehouse Overview</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 rounded-lg bg-yellow-500 flex items-center justify-center">
              <Package className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Pending Material Requests</p>
              <p className="text-2xl font-bold text-gray-900">{data.pendingMaterials}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 rounded-lg bg-red-500 flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Low Stock Items</p>
              <p className="text-2xl font-bold text-gray-900">{data.lowStockItems.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 rounded-lg bg-blue-500 flex items-center justify-center">
              <Truck className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Recent Batches</p>
              <p className="text-2xl font-bold text-gray-900">{data.recentBatches.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Low Stock Alerts */}
      {data.lowStockItems.length > 0 && (
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            <h2 className="text-lg font-semibold text-gray-900">Low Stock Alerts</h2>
          </div>
          <div className="p-6 space-y-4">
            {data.lowStockItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-900">{formatCategory(item.category)}</p>
                  <p className="text-sm text-gray-500">
                    Batch: {item.batch.batchNumber} | Original: {item.quantity} units
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-red-600">{item.remainingQty}</p>
                  <p className="text-sm text-gray-500">remaining</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Batches */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recent Batches</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Batch Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Arrival Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Items
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {data.recentBatches.map((batch) => (
                <tr key={batch.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {batch.batchNumber}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <BatchStatusBadge status={batch.status} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {batch.arrivalFactDate
                      ? new Date(batch.arrivalFactDate).toLocaleDateString()
                      : batch.arrivalPlanDate
                      ? `Planned: ${new Date(batch.arrivalPlanDate).toLocaleDateString()}`
                      : '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {batch.items.map((item) => (
                      <span key={item.id} className="inline-block mr-2">
                        {formatCategory(item.category)} ({item.remainingQty}/{item.quantity})
                      </span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <QuickInfo user={user} />
    </div>
  );
}

// ============================================================================
// Logistics Dashboard Component
// ============================================================================
function LogisticsDashboard({
  data,
  user
}: {
  data: LogisticsDashboardData;
  user: ReturnType<typeof useAuthStore>['user'];
}) {
  const formatCategory = (category: string) => {
    return category
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Logistics Overview</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 rounded-lg bg-orange-500 flex items-center justify-center">
              <Clock className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Pending Deliveries</p>
              <p className="text-2xl font-bold text-gray-900">{data.pendingDeliveries}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 rounded-lg bg-blue-500 flex items-center justify-center">
              <Truck className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">My Active Deliveries</p>
              <p className="text-2xl font-bold text-gray-900">{data.myDeliveries.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 rounded-lg bg-purple-500 flex items-center justify-center">
              <Package className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Supply Orders In Transit</p>
              <p className="text-2xl font-bold text-gray-900">{data.supplyOrdersInTransit.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* My Active Deliveries */}
      <div className="bg-white rounded-lg shadow mb-8">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">My Active Deliveries</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Project
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Items
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {data.myDeliveries.map((delivery) => (
                <tr key={delivery.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {delivery.project.projectNumber}
                      </div>
                      <div className="text-sm text-gray-500">{delivery.project.name}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <DeliveryStatusBadge status={delivery.status} />
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {delivery.items.map((item, idx) => (
                      <span key={idx}>
                        {formatCategory(item.category)} ({item.quantity})
                        {idx < delivery.items.length - 1 ? ', ' : ''}
                      </span>
                    ))}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(delivery.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {delivery.status === 'assigned' && (
                      <button className="px-3 py-1 text-sm font-medium text-white bg-green-600 rounded hover:bg-green-700">
                        GOT
                      </button>
                    )}
                    {delivery.status === 'in_transit' && (
                      <button className="px-3 py-1 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700">
                        GAVE
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {data.myDeliveries.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                    No active deliveries
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Supply Orders In Transit */}
      {data.supplyOrdersInTransit.length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Supply Orders In Transit</h2>
          </div>
          <div className="p-6 space-y-4">
            {data.supplyOrdersInTransit.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between p-4 bg-purple-50 border border-purple-200 rounded-lg"
              >
                <div>
                  <p className="font-medium text-gray-900">{order.orderNumber}</p>
                  <p className="text-sm text-gray-500">
                    Status: {order.status.replace('_', ' ')}
                  </p>
                  {order.tracking.length > 0 && (
                    <p className="text-sm text-gray-500">
                      Last update: {order.tracking[0].stage.replace('_', ' ')} -{' '}
                      {new Date(order.tracking[0].stageDate).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-purple-600">
                    {formatCurrency(order.totalCost, order.currency)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <QuickInfo user={user} />
    </div>
  );
}

// ============================================================================
// Cash/Accounting Dashboard Component
// ============================================================================
function CashDashboard({
  data,
  user,
  role
}: {
  data: CashDashboardData;
  user: ReturnType<typeof useAuthStore>['user'];
  role: string | null;
}) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('uz-UZ').format(amount) + ' UZS';
  };

  const title = role === 'accounting' ? 'Accounting Overview' : 'Cash Management';

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{title}</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 rounded-lg bg-yellow-500 flex items-center justify-center">
              <Clock className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Pending Expenses</p>
              <p className="text-2xl font-bold text-gray-900">{data.pendingExpenses}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 rounded-lg bg-red-500 flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Overdue Proofs</p>
              <p className="text-2xl font-bold text-gray-900">{data.overdueProofs.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 rounded-lg bg-green-500 flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Total Received</p>
              <p className="text-lg font-bold text-green-600">{formatCurrency(data.totalReceived)}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="w-12 h-12 rounded-lg bg-orange-500 flex items-center justify-center">
              <DollarSign className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Outstanding Debt</p>
              <p className="text-lg font-bold text-red-600">{formatCurrency(data.totalDebt)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Overdue Proofs */}
      {data.overdueProofs.length > 0 && (
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            <h2 className="text-lg font-semibold text-gray-900">Overdue Expense Proofs</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Requester
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Project
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Deadline
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.overdueProofs.map((proof) => (
                  <tr key={proof.id} className="hover:bg-gray-50 bg-red-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {proof.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {proof.requester.firstName} {proof.requester.lastName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {proof.project.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatCurrency(proof.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600 font-medium">
                      {new Date(proof.proofDeadline).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <ExpenseStatusBadge status={proof.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Financial Summary */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Financial Summary</h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500 mb-1">Total Contract Value</p>
              <p className="text-xl font-bold text-gray-900">{formatCurrency(data.totalContractValue)}</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-sm text-gray-500 mb-1">Total Received</p>
              <p className="text-xl font-bold text-green-600">{formatCurrency(data.totalReceived)}</p>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <p className="text-sm text-gray-500 mb-1">Outstanding</p>
              <p className="text-xl font-bold text-red-600">{formatCurrency(data.totalDebt)}</p>
            </div>
          </div>
          <div className="mt-4">
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div
                className="bg-green-500 h-4 rounded-full"
                style={{ width: `${(data.totalReceived / data.totalContractValue) * 100}%` }}
              />
            </div>
            <p className="text-sm text-gray-500 mt-2 text-center">
              {((data.totalReceived / data.totalContractValue) * 100).toFixed(1)}% collected
            </p>
          </div>
        </div>
      </div>

      <QuickInfo user={user} />
    </div>
  );
}

// ============================================================================
// Founder Dashboard Component
// ============================================================================
function FounderDashboard({
  data,
  user
}: {
  data: FounderDashboardData | null;
  user: ReturnType<typeof useAuthStore>['user'];
}) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('uz-UZ').format(amount) + ' UZS';
  };

  if (!data) {
    return <div>No data available</div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Company Overview</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Projects" value={String(data.totalProjects)} color="blue" />
        <StatCard title="Active Projects" value={String(data.activeProjects)} color="green" />
        <StatCard title="Completed" value={String(data.completedProjects)} color="gray" />
        <StatCard
          title="Waiting"
          value={String(data.waitingProjects || 0)}
          color="yellow"
        />
      </div>

      {/* Financial Summary */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500 mb-2">Total Contract Value</h3>
          <p className="text-2xl font-bold text-gray-900">
            {formatCurrency(data.totalContractValue)}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500 mb-2">Total Received</h3>
          <p className="text-2xl font-bold text-green-600">
            {formatCurrency(data.totalReceived)}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-sm font-medium text-gray-500 mb-2">Outstanding Debt</h3>
          <p className="text-2xl font-bold text-red-600">
            {formatCurrency(data.totalDebt)}
          </p>
        </div>
      </div>

      {/* Alerts Section */}
      {data.alerts && data.alerts.length > 0 && (
        <div className="mt-8 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Alerts</h2>
          </div>
          <div className="p-6 space-y-4">
            {data.alerts.map((alert) => (
              <div
                key={alert.id}
                className={cn(
                  'p-4 rounded-lg border-l-4',
                  alert.severity === 'high' && 'bg-red-50 border-red-500',
                  alert.severity === 'medium' && 'bg-yellow-50 border-yellow-500',
                  alert.severity === 'low' && 'bg-blue-50 border-blue-500'
                )}
              >
                <p className="text-sm font-medium text-gray-900">{alert.message}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {new Date(alert.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Projects */}
      {data.recentProjects && data.recentProjects.length > 0 && (
        <div className="mt-8 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Recent Projects</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Project
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contract
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.recentProjects.map((project) => (
                  <tr key={project.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {project.projectNumber}
                        </div>
                        <div className="text-sm text-gray-500">{project.name}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {project.client.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge status={project.currentStatus} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {project.contract ? formatCurrency(project.contract.amount) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <QuickInfo user={user} />
    </div>
  );
}

// ============================================================================
// Shared Components
// ============================================================================

function QuickInfo({ user }: { user: ReturnType<typeof useAuthStore>['user'] }) {
  return (
    <div className="mt-8 bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Info</h2>
      <div className="space-y-2 text-sm text-gray-600">
        <p>
          <span className="font-medium">Logged in as:</span> {user?.firstName} {user?.lastName}
        </p>
        <p>
          <span className="font-medium">Role:</span>{' '}
          <span className="capitalize">{user?.role}</span>
        </p>
        <p>
          <span className="font-medium">Email:</span> {user?.email}
        </p>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  color,
  isLarge = false,
}: {
  title: string;
  value: string;
  color: 'blue' | 'green' | 'yellow' | 'gray';
  isLarge?: boolean;
}) {
  const colorClasses = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    gray: 'bg-gray-500',
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center">
        <div className={cn('w-12 h-12 rounded-lg flex items-center justify-center', colorClasses[color])}>
          <span className="text-white text-xl font-bold">#</span>
        </div>
        <div className="ml-4">
          <p className="text-sm text-gray-500">{title}</p>
          <p className={cn('font-bold text-gray-900', isLarge ? 'text-lg' : 'text-2xl')}>
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusColors: Record<string, string> = {
    created: 'bg-gray-100 text-gray-800',
    in_processing: 'bg-blue-100 text-blue-800',
    contract_signed: 'bg-purple-100 text-purple-800',
    preparation: 'bg-yellow-100 text-yellow-800',
    in_process: 'bg-indigo-100 text-indigo-800',
    waiting: 'bg-orange-100 text-orange-800',
    installed: 'bg-teal-100 text-teal-800',
    delivered: 'bg-cyan-100 text-cyan-800',
    completed: 'bg-green-100 text-green-800',
    blocked: 'bg-red-100 text-red-800',
  };

  const formatStatus = (s: string) => {
    return s
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
        statusColors[status] || 'bg-gray-100 text-gray-800'
      )}
    >
      {formatStatus(status)}
    </span>
  );
}

function BatchStatusBadge({ status }: { status: string }) {
  const statusColors: Record<string, string> = {
    planned: 'bg-yellow-100 text-yellow-800',
    ordered: 'bg-blue-100 text-blue-800',
    in_transit: 'bg-purple-100 text-purple-800',
    arrived: 'bg-green-100 text-green-800',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize',
        statusColors[status] || 'bg-gray-100 text-gray-800'
      )}
    >
      {status.replace('_', ' ')}
    </span>
  );
}

function DeliveryStatusBadge({ status }: { status: string }) {
  const statusColors: Record<string, string> = {
    pending: 'bg-gray-100 text-gray-800',
    approved: 'bg-blue-100 text-blue-800',
    assigned: 'bg-yellow-100 text-yellow-800',
    got: 'bg-purple-100 text-purple-800',
    in_transit: 'bg-indigo-100 text-indigo-800',
    gave: 'bg-cyan-100 text-cyan-800',
    confirmed: 'bg-teal-100 text-teal-800',
    delivered: 'bg-green-100 text-green-800',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium uppercase',
        statusColors[status] || 'bg-gray-100 text-gray-800'
      )}
    >
      {status.replace('_', ' ')}
    </span>
  );
}

function ExpenseStatusBadge({ status }: { status: string }) {
  const statusColors: Record<string, string> = {
    pending: 'bg-gray-100 text-gray-800',
    approved: 'bg-blue-100 text-blue-800',
    cash_issued: 'bg-yellow-100 text-yellow-800',
    proof_submitted: 'bg-purple-100 text-purple-800',
    completed: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
        statusColors[status] || 'bg-gray-100 text-gray-800'
      )}
    >
      {status.replace('_', ' ')}
    </span>
  );
}
