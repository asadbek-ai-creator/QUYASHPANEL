import { useState } from 'react';
import {
  Truck,
  Package,
  MapPin,
  Phone,
  User,
  Loader2,
  Filter,
  CheckCircle2,
  ArrowRight,
  Clock,
  AlertCircle,
  Navigation,
} from 'lucide-react';
import { format } from 'date-fns';
import { useDeliveries, useMarkGot, useMarkGave } from '../api/useDeliveries';
import { useAuthStore } from '../../../store/authStore';
import { cn } from '../../../lib/utils';
import { DELIVERY_STATUS_CONFIG, DEFAULT_STATUS_CONFIG, type Delivery, type DeliveryStatus } from '../../../types/delivery';
import { getCategoryLabel } from '../../../types/warehouse';

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All Deliveries' },
  { value: 'approved', label: 'Ready for Pickup' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'got', label: 'In Transit' },
  { value: 'gave', label: 'Waiting Confirmation' },
  { value: 'confirmed', label: 'Completed' },
];

// Allowed roles for this page
const ALLOWED_ROLES = ['logistics', 'director', 'founder'];

export function DeliveriesPage() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const { data, isLoading, error, refetch } = useDeliveries(statusFilter || undefined);
  const currentUser = useAuthStore((state) => state.user);
  const role = useAuthStore((state) => state.role);

  // Role check
  const hasAccess = ALLOWED_ROLES.includes(role || '');

  // Get deliveries from API data
  const deliveries: Delivery[] = data?.data || [];

  // Show success message
  const showSuccess = (message: string) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  // Refetch deliveries after status update
  const handleStatusUpdate = () => {
    console.log('[DeliveriesPage] Refetching deliveries after status update');
    refetch();
  };

  // Filter deliveries based on status (already filtered by API, but for display)
  const filteredDeliveries = deliveries;

  // Access denied view
  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <AlertCircle className="h-16 w-16 text-red-400 mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
        <p className="text-gray-500">
          You don't have permission to view this page.
          <br />
          This page is only accessible to Logistics staff.
        </p>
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

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Deliveries</h1>
          <p className="text-sm text-gray-500 mt-1">
            Track and manage delivery assignments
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

      {/* Deliveries List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <p className="text-red-600">Failed to load deliveries</p>
        </div>
      ) : filteredDeliveries.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <Truck className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No deliveries found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDeliveries.map((delivery) => (
            <DeliveryCard
              key={delivery.id}
              delivery={delivery}
              currentUserId={currentUser?.id}
              onRefetch={handleStatusUpdate}
              onShowSuccess={showSuccess}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Delivery Card Component
// ============================================================================

function DeliveryCard({
  delivery,
  currentUserId,
  onRefetch,
  onShowSuccess,
}: {
  delivery: Delivery;
  currentUserId?: string;
  onRefetch: () => void;
  onShowSuccess: (message: string) => void;
}) {
  const markGot = useMarkGot();
  const markGave = useMarkGave();

  const isAssignedToMe = delivery.assignedTo?.id === currentUserId;

  const handleMarkGot = async () => {
    console.log('[DeliveryCard] Marking GOT for delivery:', delivery.id);
    try {
      await markGot.mutateAsync(delivery.id);
      console.log('[DeliveryCard] GOT mutation succeeded, showing success message');
      onShowSuccess('Picked up! You are now in transit.');
      // Refetch to get updated data
      onRefetch();
    } catch (error) {
      console.error('[DeliveryCard] Failed to mark GOT:', error);
    }
  };

  const handleMarkGave = async () => {
    console.log('[DeliveryCard] Marking GAVE for delivery:', delivery.id);
    try {
      await markGave.mutateAsync(delivery.id);
      console.log('[DeliveryCard] GAVE mutation succeeded, showing success message');
      onShowSuccess('Delivered! Waiting for Brigadier confirmation.');
      // Refetch to get updated data
      onRefetch();
    } catch (error) {
      console.error('[DeliveryCard] Failed to mark GAVE:', error);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-100">
      {/* Card Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 truncate">
              {delivery.project?.name || 'Unknown Project'}
            </h3>
            <p className="text-sm text-gray-500">
              {delivery.project?.projectNumber || 'N/A'} • {delivery.id}
            </p>
          </div>
          <DeliveryStatusBadge status={delivery.status} />
        </div>
      </div>

      {/* Items List */}
      <div className="p-4 bg-gray-50 border-b border-gray-100">
        <p className="text-xs font-medium text-gray-500 uppercase mb-2">Items</p>
        <div className="space-y-1">
          {delivery.items?.length > 0 ? (
            delivery.items.map((item) => (
              <div key={item.id} className="flex items-center gap-2 text-sm">
                <Package className="h-4 w-4 text-gray-400" />
                <span className="text-gray-700">
                  {getCategoryLabel(item.category)} × {item.quantity}
                </span>
              </div>
            ))
          ) : (
            <span className="text-sm text-gray-500">No items</span>
          )}
        </div>
      </div>

      {/* Destination Info */}
      <div className="p-4 border-b border-gray-100">
        <div className="space-y-2">
          <div className="flex items-start gap-2">
            <User className="h-4 w-4 text-gray-400 mt-0.5" />
            <span className="text-sm text-gray-700">{delivery.project?.client?.name || 'Unknown Client'}</span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="h-4 w-4 text-gray-400 mt-0.5" />
            <span className="text-sm text-gray-700">{delivery.project?.client?.address || 'No address'}</span>
          </div>
          {delivery.project?.client?.phone && (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-gray-400" />
              <a
                href={`tel:${delivery.project.client.phone}`}
                className="text-sm text-blue-600 hover:underline"
              >
                {delivery.project.client.phone}
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Driver Info (if assigned) */}
      {delivery.assignedTo && (
        <div className="px-4 py-3 bg-purple-50 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-purple-600" />
            <span className="text-sm text-purple-700">
              Driver: {delivery.assignedTo.firstName} {delivery.assignedTo.lastName}
              {isAssignedToMe && (
                <span className="ml-1 text-xs bg-purple-200 text-purple-800 px-1.5 py-0.5 rounded">
                  You
                </span>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Timestamps */}
      {(delivery.gotAt || delivery.gaveAt) && (
        <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
          <div className="flex flex-wrap gap-3 text-xs text-gray-500">
            {delivery.gotAt && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                GOT: {format(new Date(delivery.gotAt), 'MMM d, HH:mm')}
              </span>
            )}
            {delivery.gaveAt && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                GAVE: {format(new Date(delivery.gaveAt), 'MMM d, HH:mm')}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="p-4">
        <DeliveryActions
          delivery={delivery}
          isAssignedToMe={isAssignedToMe}
          onMarkGot={handleMarkGot}
          onMarkGave={handleMarkGave}
          isGotLoading={markGot.isPending}
          isGaveLoading={markGave.isPending}
        />
      </div>
    </div>
  );
}

// ============================================================================
// Action Buttons Component
// ============================================================================

function DeliveryActions({
  delivery,
  isAssignedToMe,
  onMarkGot,
  onMarkGave,
  isGotLoading,
  isGaveLoading,
}: {
  delivery: Delivery;
  isAssignedToMe: boolean;
  onMarkGot: () => void;
  onMarkGave: () => void;
  isGotLoading: boolean;
  isGaveLoading: boolean;
}) {
  const { status } = delivery;

  // ==========================================================================
  // Condition 1: approved OR assigned → Blue "GOT (Pick Up)" button
  // Driver can pick up from warehouse
  // ==========================================================================
  if (status === 'approved' || status === 'assigned') {
    // If assigned to someone else, show info only
    if (status === 'assigned' && !isAssignedToMe) {
      return (
        <div className="flex items-center justify-center gap-2 py-3 px-4 bg-purple-50 rounded-lg">
          <Truck className="h-5 w-5 text-purple-600" />
          <span className="text-base font-medium text-purple-700">
            Assigned to {delivery.assignedTo?.firstName}
          </span>
        </div>
      );
    }

    return (
      <button
        onClick={onMarkGot}
        disabled={isGotLoading}
        className={cn(
          'w-full flex items-center justify-center gap-3',
          'py-4 px-6 rounded-xl',
          'bg-blue-600 hover:bg-blue-700 active:bg-blue-800',
          'text-white text-lg font-semibold',
          'transition-colors shadow-lg',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'min-h-[56px]' // Ensure large touch target for mobile
        )}
      >
        {isGotLoading ? (
          <Loader2 className="h-6 w-6 animate-spin" />
        ) : (
          <>
            <Package className="h-6 w-6" />
            GOT (Pick Up)
          </>
        )}
      </button>
    );
  }

  // ==========================================================================
  // Condition 2: got → "In Transit" badge + Green "GAVE (Deliver)" button
  // ==========================================================================
  if (status === 'got' || status === 'in_transit') {
    return (
      <div className="space-y-3">
        {/* In Transit Badge */}
        <div className="flex items-center justify-center gap-2 py-2 px-4 bg-amber-100 rounded-lg">
          <Navigation className="h-5 w-5 text-amber-600" />
          <span className="text-base font-semibold text-amber-700">In Transit</span>
        </div>

        {/* GAVE Button - only for assigned driver */}
        {isAssignedToMe && (
          <button
            onClick={onMarkGave}
            disabled={isGaveLoading}
            className={cn(
              'w-full flex items-center justify-center gap-3',
              'py-4 px-6 rounded-xl',
              'bg-green-600 hover:bg-green-700 active:bg-green-800',
              'text-white text-lg font-semibold',
              'transition-colors shadow-lg',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'min-h-[56px]' // Ensure large touch target for mobile
            )}
          >
            {isGaveLoading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <>
                <ArrowRight className="h-6 w-6" />
                GAVE (Deliver)
              </>
            )}
          </button>
        )}
      </div>
    );
  }

  // ==========================================================================
  // Condition 3: gave → "Waiting for Brigadier Confirmation" (no buttons)
  // ==========================================================================
  if (status === 'gave' || status === 'delivered') {
    return (
      <div className="flex items-center justify-center gap-3 py-4 px-4 bg-amber-50 border-2 border-amber-200 rounded-xl">
        <Clock className="h-6 w-6 text-amber-600" />
        <span className="text-base font-semibold text-amber-700">
          Waiting for Brigadier Confirmation
        </span>
      </div>
    );
  }

  // ==========================================================================
  // Condition 4: confirmed → "Completed"
  // ==========================================================================
  if (status === 'confirmed') {
    return (
      <div className="flex items-center justify-center gap-3 py-4 px-4 bg-green-50 border-2 border-green-200 rounded-xl">
        <CheckCircle2 className="h-6 w-6 text-green-600" />
        <span className="text-base font-semibold text-green-700">
          Completed
        </span>
      </div>
    );
  }

  // ==========================================================================
  // Default: Pending status
  // ==========================================================================
  return (
    <div className="flex items-center justify-center gap-2 py-3 px-4 bg-gray-100 rounded-lg">
      <Clock className="h-5 w-5 text-gray-500" />
      <span className="text-base font-medium text-gray-600">Pending</span>
    </div>
  );
}

// ============================================================================
// Status Badge Component
// ============================================================================

function DeliveryStatusBadge({ status }: { status: DeliveryStatus | string }) {
  // Use fallback config if status is not found in the mapping
  const config = DELIVERY_STATUS_CONFIG[status as DeliveryStatus] || DEFAULT_STATUS_CONFIG;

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
