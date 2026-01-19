// Expense Status
export type ExpenseStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cash_issued'
  | 'proof_submitted'
  | 'closed';

export const EXPENSE_STATUS_CONFIG: Record<
  string,
  { label: string; color: string; bgColor: string }
> = {
  pending: {
    label: 'Pending',
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-100',
  },
  approved: {
    label: 'Approved',
    color: 'text-blue-700',
    bgColor: 'bg-blue-100',
  },
  rejected: {
    label: 'Rejected',
    color: 'text-red-700',
    bgColor: 'bg-red-100',
  },
  cash_issued: {
    label: 'Cash Issued',
    color: 'text-purple-700',
    bgColor: 'bg-purple-100',
  },
  proof_submitted: {
    label: 'Proof Submitted',
    color: 'text-teal-700',
    bgColor: 'bg-teal-100',
  },
  closed: {
    label: 'Closed',
    color: 'text-green-700',
    bgColor: 'bg-green-100',
  },
};

export const DEFAULT_EXPENSE_STATUS_CONFIG = {
  label: 'Unknown',
  color: 'text-gray-700',
  bgColor: 'bg-gray-100',
};

// Expense Types
export type ExpenseType =
  | 'transport'
  | 'small_expense'
  | 'materials'
  | 'tools'
  | 'food'
  | 'other';

export const EXPENSE_TYPE_CONFIG: Record<
  string,
  { label: string; icon: string }
> = {
  transport: { label: 'Transport', icon: 'truck' },
  small_expense: { label: 'Small Expense', icon: 'receipt' },
  materials: { label: 'Materials', icon: 'package' },
  tools: { label: 'Tools', icon: 'wrench' },
  food: { label: 'Food & Meals', icon: 'utensils' },
  other: { label: 'Other', icon: 'circle' },
};

// Proof
export interface ExpenseProof {
  id: string;
  url: string;
  type: string;
  uploadedAt?: string;
}

// Expense
export interface Expense {
  id: string;
  projectId: string;
  amount: number;
  description: string;
  expenseType: ExpenseType | string;
  status: ExpenseStatus | string;
  proofRequired: boolean;
  proofSubmittedAt?: string | null;
  proofVerified?: boolean;
  proofDeadline?: string;
  cashIssuedAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt?: string;
  // Related data
  project?: {
    id?: string;
    name: string;
    projectNumber?: string;
  };
  requester?: {
    id?: string;
    firstName: string;
    lastName: string;
    role?: string;
  };
  approvedBy?: {
    id?: string;
    firstName: string;
    lastName: string;
  };
  proofs?: ExpenseProof[];
}

// API Responses
export interface ExpensesResponse {
  success: boolean;
  data: Expense[];
}

export interface ExpenseResponse {
  success: boolean;
  data: Expense;
  message?: string;
}

// Helper to format amount in UZS
export function formatUZS(amount: number): string {
  return new Intl.NumberFormat('uz-UZ', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount) + ' UZS';
}

// Helper to get expense type label
export function getExpenseTypeLabel(type: string): string {
  return EXPENSE_TYPE_CONFIG[type]?.label || type;
}
