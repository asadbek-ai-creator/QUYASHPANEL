import { useState } from 'react';
import {
  Package,
  Truck,
  AlertTriangle,
  Loader2,
  Box,
  Calendar,
  Building2,
  TrendingDown,
  ClipboardList,
  CheckCircle2,
  XCircle,
  User,
} from 'lucide-react';
import { format } from 'date-fns';
import {
  useWarehouseReport,
  useMaterialRequests,
  useApproveMaterial,
  useRejectMaterial,
  useCreateDelivery,
  type MaterialRequest,
} from '../api/useWarehouse';
import { useAuthStore } from '../../../store/authStore';
import { cn } from '../../../lib/utils';
import { getCategoryLabel } from '../../../types/warehouse';
import type { InventoryItem, Batch, LowStockItem } from '../../../types/warehouse';

type TabId = 'inventory' | 'batches' | 'requests';

export function WarehousePage() {
  const [activeTab, setActiveTab] = useState<TabId>('inventory');
  const { data, isLoading, error } = useWarehouseReport();
  const role = useAuthStore((state) => state.role);

  const inventory = data?.data?.inventory || {};
  const batches = data?.data?.batches;
  const lowStock = data?.data?.lowStock || [];

  // Check if user has warehouse role to show material requests tab
  const canManageMaterials = role === 'warehouse' || role === 'founder' || role === 'director';

  // Convert inventory object to array for easier rendering
  const inventoryItems = Object.entries(inventory).map(([category, item]) => ({
    category,
    ...item,
  }));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">Failed to load warehouse data</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Warehouse</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage inventory and track incoming batches
          </p>
        </div>
      </div>

      {/* Low Stock Alert */}
      {lowStock.length > 0 && <LowStockAlert items={lowStock} />}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <SummaryCard
          icon={Box}
          label="Total Categories"
          value={inventoryItems.length.toString()}
          color="blue"
        />
        <SummaryCard
          icon={Package}
          label="Total Items"
          value={inventoryItems.reduce((sum, item) => sum + item.total, 0).toLocaleString()}
          color="green"
        />
        <SummaryCard
          icon={Truck}
          label="Batches In Transit"
          value={batches?.planned?.toString() || '0'}
          color="orange"
        />
        <SummaryCard
          icon={TrendingDown}
          label="Low Stock Items"
          value={lowStock.length.toString()}
          color={lowStock.length > 0 ? 'red' : 'gray'}
        />
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex">
            <button
              onClick={() => setActiveTab('inventory')}
              className={cn(
                'flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors',
                activeTab === 'inventory'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              )}
            >
              <Package className="h-4 w-4" />
              Current Stock
            </button>
            <button
              onClick={() => setActiveTab('batches')}
              className={cn(
                'flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors',
                activeTab === 'batches'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              )}
            >
              <Truck className="h-4 w-4" />
              Incoming Batches
            </button>
            {canManageMaterials && (
              <button
                onClick={() => setActiveTab('requests')}
                className={cn(
                  'flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors',
                  activeTab === 'requests'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                )}
              >
                <ClipboardList className="h-4 w-4" />
                Material Requests
              </button>
            )}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'inventory' && (
            <InventoryTab items={inventoryItems} lowStock={lowStock} />
          )}
          {activeTab === 'batches' && <BatchesTab />}
          {activeTab === 'requests' && canManageMaterials && <MaterialRequestsTab />}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Components
// ============================================================================

function SummaryCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  color: 'blue' | 'green' | 'orange' | 'red' | 'gray';
}) {
  const colorStyles = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    orange: 'bg-orange-50 text-orange-600',
    red: 'bg-red-50 text-red-600',
    gray: 'bg-gray-50 text-gray-600',
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex items-center gap-3">
        <div className={cn('p-2 rounded-lg', colorStyles[color])}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
}

function LowStockAlert({ items }: { items: LowStockItem[] }) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
        <div>
          <h3 className="font-medium text-red-800">Low Stock Warning</h3>
          <p className="text-sm text-red-700 mt-1">
            The following items are below their minimum threshold:
          </p>
          <ul className="mt-2 space-y-1">
            {items.map((item) => (
              <li key={item.category} className="text-sm text-red-700">
                • <span className="font-medium">{getCategoryLabel(item.category)}</span>:{' '}
                {item.available} available (threshold: {item.threshold})
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function InventoryTab({
  items,
  lowStock,
}: {
  items: (InventoryItem & { category: string })[];
  lowStock: LowStockItem[];
}) {
  const lowStockCategories = new Set(lowStock.map((item) => item.category));

  if (items.length === 0) {
    return (
      <div className="text-center py-12">
        <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500">No inventory data available</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((item) => {
        const isLowStock = lowStockCategories.has(item.category);
        const availablePercent = item.total > 0 ? (item.available / item.total) * 100 : 0;
        const reservedPercent = item.total > 0 ? (item.reserved / item.total) * 100 : 0;

        return (
          <div
            key={item.category}
            className={cn(
              'rounded-lg border p-4 transition-shadow hover:shadow-md',
              isLowStock ? 'border-red-200 bg-red-50' : 'border-gray-200 bg-white'
            )}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <CategoryIcon category={item.category} />
                <h3 className="font-semibold text-gray-900">
                  {getCategoryLabel(item.category)}
                </h3>
              </div>
              {isLowStock && (
                <span className="text-xs bg-red-100 text-red-800 px-2 py-0.5 rounded-full">
                  Low Stock
                </span>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">{item.total}</p>
                <p className="text-xs text-gray-500">Total</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{item.available}</p>
                <p className="text-xs text-gray-500">Available</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-orange-600">{item.reserved}</p>
                <p className="text-xs text-gray-500">Reserved</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1">
              <div className="h-3 bg-gray-200 rounded-full overflow-hidden flex">
                <div
                  className="bg-green-500 transition-all"
                  style={{ width: `${availablePercent}%` }}
                />
                <div
                  className="bg-orange-500 transition-all"
                  style={{ width: `${reservedPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-green-500 rounded-full" />
                  Available ({availablePercent.toFixed(0)}%)
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 bg-orange-500 rounded-full" />
                  Reserved ({reservedPercent.toFixed(0)}%)
                </span>
              </div>
            </div>

            {/* Value */}
            <div className="mt-3 pt-3 border-t border-gray-200">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Estimated Value:</span>
                <span className="font-medium text-gray-900">
                  ${item.value.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BatchesTab() {
  // Mock batches data since we're using the report endpoint
  // In real app, this would come from useBatches() hook
  const mockBatches: Batch[] = [
    {
      id: 'batch_001',
      batchNumber: 'BATCH-2024-0001',
      supplierId: 'sup_001',
      status: 'in_transit',
      totalCost: 50000,
      currency: 'USD',
      estimatedArrival: '2024-03-15T10:00:00.000Z',
      createdAt: '2024-02-01T10:00:00.000Z',
      supplier: { id: 'sup_001', name: 'China Solar Tech Co.', country: 'China' },
      items: [
        { id: 'item_001', category: 'solar_panels', quantity: 100, unitCost: 400 },
        { id: 'item_002', category: 'mounting_rails', quantity: 200, unitCost: 50 },
      ],
    },
    {
      id: 'batch_002',
      batchNumber: 'BATCH-2024-0002',
      supplierId: 'sup_001',
      status: 'arrived',
      totalCost: 35000,
      currency: 'USD',
      estimatedArrival: '2024-02-20T10:00:00.000Z',
      actualArrival: '2024-02-19T14:00:00.000Z',
      createdAt: '2024-01-15T10:00:00.000Z',
      supplier: { id: 'sup_001', name: 'China Solar Tech Co.', country: 'China' },
      items: [
        { id: 'item_003', category: 'inverters', quantity: 20, unitCost: 1750 },
      ],
    },
    {
      id: 'batch_003',
      batchNumber: 'BATCH-2024-0003',
      supplierId: 'sup_002',
      status: 'pending',
      totalCost: 25000,
      currency: 'USD',
      estimatedArrival: '2024-04-01T10:00:00.000Z',
      createdAt: '2024-02-15T10:00:00.000Z',
      supplier: { id: 'sup_002', name: 'Korea Battery Systems', country: 'Korea' },
      items: [
        { id: 'item_004', category: 'batteries', quantity: 25, unitCost: 1000 },
      ],
    },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="bg-gray-50">
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Batch #
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Supplier
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Items
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Arrival Date
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Value
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
              Status
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {mockBatches.map((batch) => (
            <tr key={batch.id} className="hover:bg-gray-50">
              <td className="px-4 py-4">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-gray-400" />
                  <span className="font-medium text-gray-900">{batch.batchNumber}</span>
                </div>
              </td>
              <td className="px-4 py-4">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-gray-900">{batch.supplier.name}</p>
                    {batch.supplier.country && (
                      <p className="text-xs text-gray-500">{batch.supplier.country}</p>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-4 py-4">
                <div className="space-y-1">
                  {batch.items.map((item) => (
                    <p key={item.id} className="text-sm text-gray-700">
                      {getCategoryLabel(item.category)} × {item.quantity}
                    </p>
                  ))}
                </div>
              </td>
              <td className="px-4 py-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-gray-900">
                      {format(new Date(batch.estimatedArrival), 'MMM d, yyyy')}
                    </p>
                    {batch.actualArrival && (
                      <p className="text-xs text-green-600">
                        Arrived: {format(new Date(batch.actualArrival), 'MMM d, yyyy')}
                      </p>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-4 py-4">
                <span className="font-medium text-gray-900">
                  ${batch.totalCost.toLocaleString()}
                </span>
              </td>
              <td className="px-4 py-4">
                <BatchStatusBadge status={batch.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BatchStatusBadge({ status }: { status: Batch['status'] }) {
  const config = {
    pending: { label: 'Pending', className: 'bg-gray-100 text-gray-800' },
    in_transit: { label: 'In Transit', className: 'bg-blue-100 text-blue-800' },
    arrived: { label: 'Arrived', className: 'bg-green-100 text-green-800' },
    inspected: { label: 'Inspected', className: 'bg-purple-100 text-purple-800' },
    stocked: { label: 'Stocked', className: 'bg-teal-100 text-teal-800' },
  };

  const { label, className } = config[status] || { label: status, className: 'bg-gray-100 text-gray-800' };

  return (
    <span className={cn('text-xs px-2.5 py-1 rounded-full font-medium', className)}>
      {label}
    </span>
  );
}

function CategoryIcon({ category }: { category: string }) {
  // Simple colored icons for different categories
  const colors: Record<string, string> = {
    solar_panels: 'bg-yellow-100 text-yellow-600',
    inverters: 'bg-blue-100 text-blue-600',
    mounting_rails: 'bg-gray-100 text-gray-600',
    batteries: 'bg-green-100 text-green-600',
    cables: 'bg-purple-100 text-purple-600',
    connectors: 'bg-orange-100 text-orange-600',
  };

  return (
    <div className={cn('p-1.5 rounded', colors[category] || 'bg-gray-100 text-gray-600')}>
      <Box className="h-4 w-4" />
    </div>
  );
}

// ============================================================================
// Material Requests Tab
// ============================================================================

// Mock initial data for material requests
const INITIAL_MATERIAL_REQUESTS: MaterialRequest[] = [
  {
    id: 'mat_005',
    category: 'solar_panels',
    quantity: 40,
    specs: { type: 'monocrystalline', wattage: 550 },
    status: 'requested',
    priority: 'high',
    createdAt: '2024-02-17T14:00:00.000Z',
    projectId: 'prj_002',
    project: {
      id: 'prj_002',
      name: 'Samarkand Hotel Solar System',
      projectNumber: 'PRJ-2024-0002',
    },
    brigadier: {
      id: 'usr_brig_001',
      firstName: 'Temur',
      lastName: 'Ergashev',
    },
  },
  {
    id: 'mat_006',
    category: 'batteries',
    quantity: 10,
    specs: { type: 'lithium', capacity: '10kWh' },
    status: 'requested',
    priority: 'medium',
    createdAt: '2024-02-16T11:00:00.000Z',
    projectId: 'prj_003',
    project: {
      id: 'prj_003',
      name: 'Bukhara Residential Complex',
      projectNumber: 'PRJ-2024-0003',
    },
    brigadier: {
      id: 'usr_brig_002',
      firstName: 'Sherzod',
      lastName: 'Mirzayev',
    },
  },
  {
    id: 'mat_007',
    category: 'inverters',
    quantity: 5,
    specs: { type: 'hybrid', capacity: '10kW' },
    status: 'requested',
    priority: 'low',
    createdAt: '2024-02-15T09:00:00.000Z',
    projectId: 'prj_004',
    project: {
      id: 'prj_004',
      name: 'Fergana Factory Installation',
      projectNumber: 'PRJ-2024-0004',
    },
    brigadier: {
      id: 'usr_brig_003',
      firstName: 'Jasur',
      lastName: 'Karimov',
    },
  },
];

function MaterialRequestsTab() {
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'delivery' | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Use local state with mock data for immediate UI updates
  const [requests, setRequests] = useState<MaterialRequest[]>(INITIAL_MATERIAL_REQUESTS);

  // API mutations (for real backend integration)
  const approveMutation = useApproveMaterial();
  const rejectMutation = useRejectMaterial();
  const createDeliveryMutation = useCreateDelivery();

  // Show success toast
  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const handleApprove = async (id: string) => {
    setProcessingId(id);
    setActionType('approve');

    try {
      // Call API (will work when backend is ready)
      await approveMutation.mutateAsync(id).catch(() => {
        // Ignore API errors for mock - we'll update local state anyway
      });

      // Update local state immediately
      setRequests((prev) =>
        prev.map((req) =>
          req.id === id ? { ...req, status: 'approved' as const } : req
        )
      );

      showSuccess('Material request approved successfully!');
    } finally {
      setProcessingId(null);
      setActionType(null);
    }
  };

  const handleReject = async (id: string) => {
    setProcessingId(id);
    setActionType('reject');

    try {
      // Call API (will work when backend is ready)
      await rejectMutation.mutateAsync({ requestId: id }).catch(() => {
        // Ignore API errors for mock
      });

      // Remove from list (or could set status to 'rejected')
      setRequests((prev) => prev.filter((req) => req.id !== id));

      showSuccess('Material request rejected.');
    } finally {
      setProcessingId(null);
      setActionType(null);
    }
  };

  const handleCreateDelivery = async (request: MaterialRequest) => {
    setProcessingId(request.id);
    setActionType('delivery');

    try {
      // Call API to create delivery
      await createDeliveryMutation.mutateAsync({
        projectId: request.projectId,
        items: [{ category: request.category, quantity: request.quantity }],
        notes: `Material request ${request.id} - ${getCategoryLabel(request.category)}`,
      }).catch(() => {
        // Ignore API errors for mock
      });

      // Update local state - mark as ordered
      setRequests((prev) =>
        prev.map((req) =>
          req.id === request.id ? { ...req, status: 'ordered' as const } : req
        )
      );

      showSuccess('Delivery Request sent to Logistics!');
    } finally {
      setProcessingId(null);
      setActionType(null);
    }
  };

  // Filter requests by status
  const pendingRequests = requests.filter((r) => r.status === 'requested');
  const approvedRequests = requests.filter((r) => r.status === 'approved');
  const processedRequests = requests.filter((r) => r.status === 'ordered' || r.status === 'delivered');

  if (requests.length === 0) {
    return (
      <div className="text-center py-12">
        <ClipboardList className="h-12 w-12 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-500">No material requests found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Success Toast */}
      {successMessage && (
        <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-in slide-in-from-top">
          <CheckCircle2 className="h-5 w-5" />
          {successMessage}
        </div>
      )}

      {/* Pending Approval */}
      {pendingRequests.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
            <span className="w-2 h-2 bg-blue-500 rounded-full" />
            Pending Approval ({pendingRequests.length})
          </h3>
          <div className="space-y-4">
            {pendingRequests.map((request) => (
              <MaterialRequestCard
                key={request.id}
                request={request}
                onApprove={handleApprove}
                onReject={handleReject}
                onCreateDelivery={handleCreateDelivery}
                isProcessing={processingId === request.id}
                actionType={processingId === request.id ? actionType : null}
              />
            ))}
          </div>
        </div>
      )}

      {/* Approved - Ready to Create Delivery */}
      {approvedRequests.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full" />
            Approved - Ready for Delivery ({approvedRequests.length})
          </h3>
          <div className="space-y-4">
            {approvedRequests.map((request) => (
              <MaterialRequestCard
                key={request.id}
                request={request}
                onApprove={handleApprove}
                onReject={handleReject}
                onCreateDelivery={handleCreateDelivery}
                isProcessing={processingId === request.id}
                actionType={processingId === request.id ? actionType : null}
              />
            ))}
          </div>
        </div>
      )}

      {/* Sent to Logistics */}
      {processedRequests.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
            <span className="w-2 h-2 bg-purple-500 rounded-full" />
            Sent to Logistics ({processedRequests.length})
          </h3>
          <div className="space-y-4">
            {processedRequests.map((request) => (
              <MaterialRequestCard
                key={request.id}
                request={request}
                onApprove={handleApprove}
                onReject={handleReject}
                onCreateDelivery={handleCreateDelivery}
                isProcessing={false}
                actionType={null}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MaterialRequestCard({
  request,
  onApprove,
  onReject,
  onCreateDelivery,
  isProcessing,
  actionType,
}: {
  request: MaterialRequest;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onCreateDelivery: (request: MaterialRequest) => void;
  isProcessing: boolean;
  actionType: 'approve' | 'reject' | 'delivery' | null;
}) {
  const priorityColors = {
    high: 'bg-red-100 text-red-800',
    medium: 'bg-yellow-100 text-yellow-800',
    low: 'bg-gray-100 text-gray-800',
  };

  const statusConfig: Record<string, { label: string; className: string }> = {
    requested: { label: 'Pending', className: 'bg-blue-100 text-blue-800' },
    approved: { label: 'Approved', className: 'bg-green-100 text-green-800' },
    ordered: { label: 'In Delivery', className: 'bg-purple-100 text-purple-800' },
    delivered: { label: 'Delivered', className: 'bg-teal-100 text-teal-800' },
  };

  const statusInfo = statusConfig[request.status] || { label: request.status, className: 'bg-gray-100 text-gray-800' };

  return (
    <div
      className={cn(
        'border rounded-lg p-4 transition-shadow hover:shadow-md',
        request.status === 'approved' && 'border-green-200 bg-green-50',
        request.status === 'ordered' && 'border-purple-200 bg-purple-50',
        request.status === 'requested' && 'border-gray-200 bg-white'
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          {/* Header */}
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <CategoryIcon category={request.category} />
            <span className="font-semibold text-gray-900">
              {getCategoryLabel(request.category)}
            </span>
            <span className="text-gray-500">× {request.quantity}</span>
            <span className={cn('text-xs px-2 py-0.5 rounded-full', priorityColors[request.priority])}>
              {request.priority}
            </span>
            <span className={cn('text-xs px-2 py-0.5 rounded-full', statusInfo.className)}>
              {statusInfo.label}
            </span>
          </div>

          {/* Project Info */}
          <div className="text-sm text-gray-600 mb-1">
            <span className="font-medium">{request.project.projectNumber}</span> - {request.project.name}
          </div>

          {/* Brigadier Info */}
          <div className="flex items-center gap-1 text-sm text-gray-500">
            <User className="h-3 w-3" />
            Requested by: {request.brigadier.firstName} {request.brigadier.lastName}
          </div>

          {/* Specs */}
          {request.specs && Object.keys(request.specs).length > 0 && (
            <div className="mt-2 text-xs text-gray-500">
              Specs: {Object.entries(request.specs).map(([key, value]) => `${key}: ${value}`).join(', ')}
            </div>
          )}

          {/* Date */}
          <div className="mt-2 text-xs text-gray-400">
            Requested: {format(new Date(request.createdAt), 'MMM d, yyyy HH:mm')}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          {/* Step 1: Approve/Reject for requested status */}
          {request.status === 'requested' && (
            <>
              <button
                onClick={() => onApprove(request.id)}
                disabled={isProcessing}
                className={cn(
                  'flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium',
                  'bg-green-600 text-white hover:bg-green-700',
                  'disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
                )}
              >
                {isProcessing && actionType === 'approve' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Approve
              </button>
              <button
                onClick={() => onReject(request.id)}
                disabled={isProcessing}
                className={cn(
                  'flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium',
                  'border border-red-300 text-red-600 hover:bg-red-50',
                  'disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
                )}
              >
                {isProcessing && actionType === 'reject' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                Reject
              </button>
            </>
          )}

          {/* Step 2: Create Delivery for approved status (Blue Primary Button) */}
          {request.status === 'approved' && (
            <button
              onClick={() => onCreateDelivery(request)}
              disabled={isProcessing}
              className={cn(
                'flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium',
                'bg-blue-600 text-white hover:bg-blue-700',
                'disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
              )}
            >
              {isProcessing && actionType === 'delivery' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Truck className="h-4 w-4" />
              )}
              Create Delivery
            </button>
          )}

          {/* Completed status indicator */}
          {request.status === 'ordered' && (
            <div className="flex items-center gap-1 text-purple-600 text-sm font-medium">
              <Truck className="h-4 w-4" />
              Sent to Logistics
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
