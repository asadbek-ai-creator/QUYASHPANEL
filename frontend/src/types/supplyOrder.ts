// Supply Order Tracking Steps
export type TrackingStep =
  | 'order_placed'
  | 'in_production'
  | 'departed_china'
  | 'china_border'
  | 'arrived';

export const TRACKING_STEPS: { key: TrackingStep; label: string }[] = [
  { key: 'order_placed', label: 'Order Placed' },
  { key: 'in_production', label: 'In Production' },
  { key: 'departed_china', label: 'Left China' },
  { key: 'china_border', label: 'China Border' },
  { key: 'arrived', label: 'Arrived' },
];

// Supply Order Status
export type SupplyOrderStatus =
  | 'draft'
  | 'pending'
  | 'pending_approval'
  | 'confirmed'
  | 'in_transit'
  | 'delivered'
  | 'completed'
  | 'cancelled';

export const SUPPLY_ORDER_STATUS_CONFIG: Record<
  string,
  { label: string; color: string; bgColor: string }
> = {
  draft: {
    label: 'Draft',
    color: 'text-gray-700',
    bgColor: 'bg-gray-100',
  },
  pending: {
    label: 'Pending',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-100',
  },
  pending_approval: {
    label: 'Pending Approval',
    color: 'text-orange-700',
    bgColor: 'bg-orange-100',
  },
  confirmed: {
    label: 'Confirmed',
    color: 'text-blue-700',
    bgColor: 'bg-blue-100',
  },
  in_transit: {
    label: 'In Transit',
    color: 'text-purple-700',
    bgColor: 'bg-purple-100',
  },
  delivered: {
    label: 'Delivered',
    color: 'text-teal-700',
    bgColor: 'bg-teal-100',
  },
  completed: {
    label: 'Completed',
    color: 'text-green-700',
    bgColor: 'bg-green-100',
  },
  cancelled: {
    label: 'Cancelled',
    color: 'text-red-700',
    bgColor: 'bg-red-100',
  },
};

export const DEFAULT_SUPPLY_STATUS_CONFIG = {
  label: 'Unknown',
  color: 'text-gray-700',
  bgColor: 'bg-gray-100',
};

// Tracking Event (from API)
export interface TrackingEvent {
  id: string;
  stage: TrackingStep;
  stageDate: string;
  notes?: string;
}

// Supply Order Item (matches API structure)
export interface SupplyOrderItem {
  id: string;
  category: string;
  quantity: number;
  unitCost: number;
  totalCost?: number;
  specs?: Record<string, unknown>;
}

// Supply Order (matches API flat structure)
export interface SupplyOrder {
  id: string;
  orderNumber: string;
  supplierId: string;
  status: SupplyOrderStatus | string;
  // Financials - flat structure
  totalCost: number;
  currency: string;
  advancePercent: number;
  advanceAmount: number;
  advancePaid: boolean;
  advancePaidAt?: string;
  finalAmount?: number;
  finalPaid: boolean;
  finalPaidAt?: string;
  finalDueDate?: string;
  // Dates
  estimatedArrival?: string;
  chinaBorderDate?: string;
  createdAt: string;
  updatedAt?: string;
  // Related data
  supplier?: {
    id: string;
    name: string;
    country?: string;
    contactPerson?: string;
    phone?: string;
    email?: string;
  };
  items: SupplyOrderItem[];
  tracking: TrackingEvent[];
  notes?: string;
}

// API Responses
export interface SupplyOrdersResponse {
  success: boolean;
  data: SupplyOrder[];
}

export interface SupplyOrderResponse {
  success: boolean;
  data: SupplyOrder;
}

// Helper to get the current tracking step from tracking events
export function getCurrentTrackingStep(tracking?: TrackingEvent[]): TrackingStep {
  if (!tracking || tracking.length === 0) {
    return 'order_placed';
  }
  // Find the latest stage by checking which steps are present
  const stages = tracking.map((t) => t.stage);
  // Return the most advanced step
  const stepOrder: TrackingStep[] = ['arrived', 'china_border', 'departed_china', 'in_production', 'order_placed'];
  for (const step of stepOrder) {
    if (stages.includes(step)) {
      return step;
    }
  }
  return 'order_placed';
}

// Helper to get step index
export function getTrackingStepIndex(step: TrackingStep): number {
  return TRACKING_STEPS.findIndex((s) => s.key === step);
}

// Helper to check if step is completed
export function isStepCompleted(currentStep: TrackingStep, checkStep: TrackingStep): boolean {
  return getTrackingStepIndex(currentStep) >= getTrackingStepIndex(checkStep);
}

// Helper to check if step is current
export function isStepCurrent(currentStep: TrackingStep, checkStep: TrackingStep): boolean {
  return currentStep === checkStep;
}
