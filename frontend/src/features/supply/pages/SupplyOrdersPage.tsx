import { useState } from 'react';
import {
  Package,
  Factory,
  Truck,
  MapPin,
  CheckCircle2,
  Loader2,
  Filter,
  AlertCircle,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Clock,
  Building2,
  Eye,
  Banknote,
} from 'lucide-react';
import { format } from 'date-fns';
import { useSupplyOrders, usePayAdvance, usePayFinal } from '../api/useSupplyOrders';
import { useAuthStore } from '../../../store/authStore';
import { cn } from '../../../lib/utils';
import {
  TRACKING_STEPS,
  SUPPLY_ORDER_STATUS_CONFIG,
  DEFAULT_SUPPLY_STATUS_CONFIG,
  getCurrentTrackingStep,
  isStepCompleted,
  isStepCurrent,
  type SupplyOrder,
  type TrackingStep,
} from '../../../types/supplyOrder';
import { getCategoryLabel } from '../../../types/warehouse';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Orders' },
  { value: 'pending', label: 'Pending' },
  { value: 'pending_approval', label: 'Pending Approval' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'completed', label: 'Completed' },
];

// Role-based access control - Accountant domain
const ACCOUNTANT_ROLES = ['accounting', 'director', 'founder'];

export function SupplyOrdersPage() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const { data, isLoading, error } = useSupplyOrders(statusFilter || undefined);
  const role = useAuthStore((state) => state.role);

  // Permission checks
  const canMakePayments = ACCOUNTANT_ROLES.includes(role || '');

  const orders = data?.data || [];

  // Mock data for demo (matches API flat structure)
  const mockOrders: SupplyOrder[] = [
    {
      id: 'so_001',
      orderNumber: 'SO-2024-0001',
      supplierId: 'sup_001',
      status: 'in_transit',
      totalCost: 50000,
      currency: 'USD',
      advancePercent: 30,
      advanceAmount: 15000,
      advancePaid: true,
      advancePaidAt: '2024-01-20T10:00:00.000Z',
      finalAmount: 35000,
      finalPaid: false,
      estimatedArrival: '2024-03-15T10:00:00.000Z',
      createdAt: '2024-01-15T10:00:00.000Z',
      supplier: {
        id: 'sup_001',
        name: 'China Solar Tech Co.',
        country: 'China',
      },
      items: [
        { id: 'soi_001', category: 'solar_panels', quantity: 100, unitCost: 400, totalCost: 40000 },
        { id: 'soi_002', category: 'mounting_rails', quantity: 200, unitCost: 50, totalCost: 10000 },
      ],
      tracking: [
        { id: 'track_001', stage: 'order_placed', stageDate: '2024-01-16T10:00:00.000Z', notes: 'Order confirmed' },
        { id: 'track_002', stage: 'in_production', stageDate: '2024-01-25T10:00:00.000Z', notes: 'Manufacturing started' },
        { id: 'track_003', stage: 'departed_china', stageDate: '2024-02-10T08:00:00.000Z', notes: 'Shipment departed' },
      ],
    },
    {
      id: 'so_002',
      orderNumber: 'SO-2024-0002',
      supplierId: 'sup_001',
      status: 'confirmed',
      totalCost: 35000,
      currency: 'USD',
      advancePercent: 30,
      advanceAmount: 10500,
      advancePaid: true,
      advancePaidAt: '2024-02-05T10:00:00.000Z',
      finalAmount: 24500,
      finalPaid: false,
      estimatedArrival: '2024-04-01T10:00:00.000Z',
      createdAt: '2024-02-01T10:00:00.000Z',
      supplier: {
        id: 'sup_001',
        name: 'China Solar Tech Co.',
        country: 'China',
      },
      items: [
        { id: 'soi_003', category: 'inverters', quantity: 20, unitCost: 1750, totalCost: 35000 },
      ],
      tracking: [
        { id: 'track_004', stage: 'order_placed', stageDate: '2024-02-02T10:00:00.000Z', notes: 'Order placed' },
        { id: 'track_005', stage: 'in_production', stageDate: '2024-02-10T10:00:00.000Z', notes: 'In production' },
      ],
    },
    {
      id: 'so_003',
      orderNumber: 'SO-2024-0003',
      supplierId: 'sup_002',
      status: 'pending_approval',
      totalCost: 25000,
      currency: 'USD',
      advancePercent: 30,
      advanceAmount: 7500,
      advancePaid: false,
      finalAmount: 17500,
      finalPaid: false,
      estimatedArrival: '2024-05-01T10:00:00.000Z',
      createdAt: '2024-02-15T10:00:00.000Z',
      supplier: {
        id: 'sup_002',
        name: 'Korea Battery Systems',
        country: 'Korea',
      },
      items: [
        { id: 'soi_004', category: 'batteries', quantity: 25, unitCost: 1000, totalCost: 25000 },
      ],
      tracking: [],
    },
    {
      id: 'so_004',
      orderNumber: 'SO-2024-0004',
      supplierId: 'sup_001',
      status: 'delivered',
      totalCost: 20000,
      currency: 'USD',
      advancePercent: 30,
      advanceAmount: 6000,
      advancePaid: true,
      advancePaidAt: '2023-12-02T10:00:00.000Z',
      finalAmount: 14000,
      finalPaid: true,
      finalPaidAt: '2024-01-18T10:00:00.000Z',
      estimatedArrival: '2024-01-20T10:00:00.000Z',
      createdAt: '2023-12-01T10:00:00.000Z',
      supplier: {
        id: 'sup_001',
        name: 'China Solar Tech Co.',
        country: 'China',
      },
      items: [
        { id: 'soi_005', category: 'solar_panels', quantity: 40, unitCost: 400, totalCost: 16000 },
        { id: 'soi_006', category: 'cables', quantity: 200, unitCost: 20, totalCost: 4000 },
      ],
      tracking: [
        { id: 'track_006', stage: 'order_placed', stageDate: '2023-12-02T10:00:00.000Z' },
        { id: 'track_007', stage: 'in_production', stageDate: '2023-12-10T10:00:00.000Z' },
        { id: 'track_008', stage: 'departed_china', stageDate: '2024-01-05T08:00:00.000Z' },
        { id: 'track_009', stage: 'china_border', stageDate: '2024-01-15T10:00:00.000Z' },
        { id: 'track_010', stage: 'arrived', stageDate: '2024-01-20T10:00:00.000Z' },
      ],
    },
  ];

  const displayOrders = orders.length > 0 ? orders : mockOrders;

  // Filter orders based on status (with safety check)
  const filteredOrders = statusFilter
    ? displayOrders?.filter((o) => o?.status === statusFilter) || []
    : displayOrders || [];

  // Calculate stats with safety checks
  const totalOrders = displayOrders?.length || 0;
  const inTransitCount = displayOrders?.filter((o) => o?.status === 'in_transit')?.length || 0;
  const pendingPaymentCount = displayOrders?.filter((o) => {
    // Check if either advance or final is unpaid
    const advanceUnpaid = o?.advancePaid === false;
    const finalUnpaid = o?.finalPaid === false;
    return advanceUnpaid || finalUnpaid;
  })?.length || 0;
  const totalValue = displayOrders?.reduce((sum, o) => sum + (o?.totalCost || 0), 0) || 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Supply Orders</h1>
          <p className="text-sm text-gray-500 mt-1">
            Track procurement orders from China
          </p>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={cn(
              'px-3 py-2 border border-gray-300 rounded-lg',
              'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
              'text-sm bg-white min-w-[180px]'
            )}
          >
            {STATUS_FILTER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          label="Total Orders"
          value={totalOrders}
          icon={Package}
          color="blue"
        />
        <SummaryCard
          label="In Transit"
          value={inTransitCount}
          icon={Truck}
          color="purple"
        />
        <SummaryCard
          label="Pending Payment"
          value={pendingPaymentCount}
          icon={DollarSign}
          color="yellow"
        />
        <SummaryCard
          label="Total Value"
          value={`$${totalValue.toLocaleString()}`}
          icon={Building2}
          color="green"
          isText
        />
      </div>

      {/* Orders List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <p className="text-red-600">Failed to load supply orders</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No supply orders found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <SupplyOrderCard
              key={order?.id || Math.random()}
              order={order}
              canMakePayments={canMakePayments}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Summary Card Component
// ============================================================================

function SummaryCard({
  label,
  value,
  icon: Icon,
  color,
  isText = false,
}: {
  label: string;
  value: number | string;
  icon: React.ComponentType<{ className?: string }>;
  color: 'blue' | 'purple' | 'yellow' | 'green';
  isText?: boolean;
}) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    green: 'bg-green-50 text-green-600',
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex items-center gap-3">
        <div className={cn('p-2 rounded-lg', colorClasses[color])}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className={cn('font-bold', isText ? 'text-lg' : 'text-2xl')}>
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Supply Order Card Component
// ============================================================================

function SupplyOrderCard({
  order,
  canMakePayments,
}: {
  order: SupplyOrder;
  canMakePayments: boolean;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const payAdvance = usePayAdvance();
  const payFinal = usePayFinal();

  if (!order) return null;

  const statusConfig = SUPPLY_ORDER_STATUS_CONFIG[order.status] || DEFAULT_SUPPLY_STATUS_CONFIG;
  const currentStep = getCurrentTrackingStep(order.tracking);

  // Calculate final amount if not provided (70% of total)
  const finalAmount = order.finalAmount ?? (order.totalCost || 0) * 0.7;

  // Payment handlers
  const handlePayAdvance = () => {
    payAdvance.mutate(order.id);
  };

  const handlePayFinal = () => {
    payFinal.mutate(order.id);
  };

  // Check if payments are pending
  const advancePending = !order.advancePaid;
  const finalPending = !order.finalPaid && order.advancePaid; // Can only pay final after advance is paid

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-100">
      {/* Card Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <Package className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{order.orderNumber || 'N/A'}</h3>
              <p className="text-sm text-gray-500">
                {order.supplier?.name || 'Unknown Supplier'} • {order.supplier?.country || 'Unknown'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <OrderStatusBadge status={order.status} />
          </div>
        </div>
      </div>

      {/* Tracking Stepper */}
      <div className="p-4 bg-gray-50 border-b border-gray-100">
        <p className="text-xs font-medium text-gray-500 uppercase mb-4">Shipment Tracking</p>
        <TrackingStepper currentStep={currentStep} />
        {order.estimatedArrival && (
          <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
            <Clock className="h-4 w-4" />
            <span>
              Estimated arrival: {format(new Date(order.estimatedArrival), 'MMM d, yyyy')}
            </span>
          </div>
        )}
      </div>

      {/* Payment Status */}
      <div className="p-4 border-b border-gray-100">
        <p className="text-xs font-medium text-gray-500 uppercase mb-3">Payment Status (30/70 Split)</p>
        <div className="flex flex-wrap gap-3">
          <PaymentBadge
            label="Advance (30%)"
            amount={order.advanceAmount || 0}
            isPaid={order.advancePaid === true}
            paidAt={order.advancePaidAt}
          />
          <PaymentBadge
            label="Final (70%)"
            amount={finalAmount}
            isPaid={order.finalPaid === true}
            paidAt={order.finalPaidAt}
          />
        </div>
      </div>

      {/* Payment Actions - Accountant domain only */}
      {(advancePending || finalPending) && (
        <div className="p-4 border-b border-gray-100 bg-blue-50">
          <p className="text-xs font-medium text-blue-600 uppercase mb-3">Payment Actions</p>
          {canMakePayments ? (
            <div className="flex flex-wrap gap-2">
              {advancePending && (
                <button
                  onClick={handlePayAdvance}
                  disabled={payAdvance.isPending}
                  className={cn(
                    'flex items-center gap-2 py-2 px-4 rounded-lg',
                    'bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm',
                    'transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                >
                  {payAdvance.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Banknote className="h-4 w-4" />
                      Pay Advance (30%)
                    </>
                  )}
                </button>
              )}
              {finalPending && (
                <button
                  onClick={handlePayFinal}
                  disabled={payFinal.isPending}
                  className={cn(
                    'flex items-center gap-2 py-2 px-4 rounded-lg',
                    'bg-green-600 hover:bg-green-700 text-white font-medium text-sm',
                    'transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                >
                  {payFinal.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Banknote className="h-4 w-4" />
                      Pay Final (70%)
                    </>
                  )}
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 py-2 px-3 bg-gray-100 rounded-lg">
              <Eye className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-600">
                View Only - Accountant action required
              </span>
            </div>
          )}
        </div>
      )}

      {/* Financials Summary */}
      <div className="p-4 border-b border-gray-100 bg-green-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-600" />
            <span className="font-medium text-gray-700">Total Cost</span>
          </div>
          <span className="text-xl font-bold text-green-700">
            ${(order.totalCost || 0).toLocaleString()} {order.currency || 'USD'}
          </span>
        </div>
      </div>

      {/* Expandable Items Section */}
      <div className="border-b border-gray-100">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full px-4 py-3 flex items-center justify-between text-sm text-gray-600 hover:bg-gray-50 transition-colors"
        >
          <span className="font-medium">
            {order.items?.length || 0} items in this order
          </span>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        {isExpanded && order.items && order.items.length > 0 && (
          <div className="px-4 pb-4">
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Item
                    </th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">
                      Qty
                    </th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">
                      Unit Cost
                    </th>
                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {order.items.map((item) => (
                    <tr key={item?.id || Math.random()}>
                      <td className="px-4 py-2">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {getCategoryLabel(item?.category || '')}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-2 text-right text-sm text-gray-700">
                        {item?.quantity || 0}
                      </td>
                      <td className="px-4 py-2 text-right text-sm text-gray-700">
                        ${(item?.unitCost || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-2 text-right text-sm font-medium text-gray-900">
                        ${(item?.totalCost || (item?.quantity || 0) * (item?.unitCost || 0)).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Footer - Created Date */}
      <div className="px-4 py-3 bg-gray-50 text-xs text-gray-500">
        Created: {order.createdAt ? format(new Date(order.createdAt), 'MMM d, yyyy') : 'N/A'}
      </div>
    </div>
  );
}

// ============================================================================
// Tracking Stepper Component
// ============================================================================

function TrackingStepper({ currentStep }: { currentStep: TrackingStep }) {
  const stepIcons: Record<TrackingStep, React.ComponentType<{ className?: string }>> = {
    order_placed: Package,
    in_production: Factory,
    departed_china: Truck,
    china_border: MapPin,
    arrived: CheckCircle2,
  };

  return (
    <div className="flex items-center justify-between">
      {TRACKING_STEPS.map((step, index) => {
        const Icon = stepIcons[step.key] || Package;
        const isCompleted = isStepCompleted(currentStep, step.key);
        const isCurrent = isStepCurrent(currentStep, step.key);
        const isLast = index === TRACKING_STEPS.length - 1;

        return (
          <div key={step.key} className="flex items-center flex-1">
            {/* Step Circle */}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors',
                  isCompleted
                    ? 'bg-green-500 border-green-500 text-white'
                    : isCurrent
                    ? 'bg-blue-500 border-blue-500 text-white'
                    : 'bg-white border-gray-300 text-gray-400'
                )}
              >
                <Icon className="h-5 w-5" />
              </div>
              <span
                className={cn(
                  'text-xs mt-1 text-center max-w-[70px]',
                  isCompleted || isCurrent ? 'text-gray-700 font-medium' : 'text-gray-400'
                )}
              >
                {step.label}
              </span>
            </div>

            {/* Connector Line */}
            {!isLast && (
              <div
                className={cn(
                  'flex-1 h-1 mx-2 rounded',
                  isCompleted && !isCurrent ? 'bg-green-500' : 'bg-gray-200'
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ============================================================================
// Payment Badge Component
// ============================================================================

function PaymentBadge({
  label,
  amount,
  isPaid,
  paidAt,
}: {
  label: string;
  amount: number;
  isPaid: boolean;
  paidAt?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-lg border',
        isPaid
          ? 'bg-green-50 border-green-200'
          : 'bg-gray-50 border-gray-200'
      )}
    >
      <div
        className={cn(
          'w-3 h-3 rounded-full',
          isPaid ? 'bg-green-500' : 'bg-gray-300'
        )}
      />
      <div>
        <p className={cn('text-sm font-medium', isPaid ? 'text-green-700' : 'text-gray-600')}>
          {label}
        </p>
        <p className={cn('text-xs', isPaid ? 'text-green-600' : 'text-gray-500')}>
          ${(amount || 0).toLocaleString()}
          {isPaid && paidAt && (
            <span className="ml-1">• Paid {format(new Date(paidAt), 'MMM d')}</span>
          )}
          {!isPaid && <span className="ml-1 text-red-500">• Unpaid</span>}
        </p>
      </div>
      {isPaid && <CheckCircle2 className="h-4 w-4 text-green-500 ml-auto" />}
    </div>
  );
}

// ============================================================================
// Order Status Badge Component
// ============================================================================

function OrderStatusBadge({ status }: { status: string }) {
  const config = SUPPLY_ORDER_STATUS_CONFIG[status] || DEFAULT_SUPPLY_STATUS_CONFIG;

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium',
        config.bgColor,
        config.color
      )}
    >
      {config.label}
    </span>
  );
}
