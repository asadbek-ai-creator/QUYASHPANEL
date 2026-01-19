export type DeliveryStatus =
  | 'pending'
  | 'approved'
  | 'assigned'
  | 'got'
  | 'in_transit'
  | 'gave'
  | 'delivered'
  | 'confirmed'
  | 'cancelled';

export interface DeliveryItem {
  id: string;
  category: string;
  quantity: number;
  specs?: Record<string, unknown>;
}

export interface Delivery {
  id: string;
  projectId: string;
  status: DeliveryStatus;
  createdAt: string;
  updatedAt?: string;
  assignedTo?: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
  gotAt?: string;
  gaveAt?: string;
  confirmedAt?: string;
  project: {
    id: string;
    name: string;
    projectNumber: string;
    client: {
      name: string;
      phone: string;
      address: string;
    };
  };
  items: DeliveryItem[];
  notes?: string;
}

export interface DeliveriesResponse {
  success: boolean;
  data: Delivery[];
}

export interface DeliveryResponse {
  success: boolean;
  data: Delivery;
  message?: string;
}

// Default fallback config for unknown statuses
export const DEFAULT_STATUS_CONFIG = {
  label: 'Unknown',
  color: 'text-gray-700',
  bgColor: 'bg-gray-100',
};

// Status display configuration
export const DELIVERY_STATUS_CONFIG: Record<
  DeliveryStatus,
  { label: string; color: string; bgColor: string }
> = {
  pending: {
    label: 'Pending',
    color: 'text-gray-700',
    bgColor: 'bg-gray-100',
  },
  approved: {
    label: 'Ready for Pickup',
    color: 'text-blue-700',
    bgColor: 'bg-blue-100',
  },
  assigned: {
    label: 'Assigned',
    color: 'text-purple-700',
    bgColor: 'bg-purple-100',
  },
  got: {
    label: 'Picked Up',
    color: 'text-orange-700',
    bgColor: 'bg-orange-100',
  },
  in_transit: {
    label: 'In Transit',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-100',
  },
  gave: {
    label: 'Handed Over',
    color: 'text-amber-700',
    bgColor: 'bg-amber-100',
  },
  delivered: {
    label: 'Delivered',
    color: 'text-teal-700',
    bgColor: 'bg-teal-100',
  },
  confirmed: {
    label: 'Confirmed',
    color: 'text-green-700',
    bgColor: 'bg-green-100',
  },
  cancelled: {
    label: 'Cancelled',
    color: 'text-red-700',
    bgColor: 'bg-red-100',
  },
};
