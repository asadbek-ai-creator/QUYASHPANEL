export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const PROJECT_STATUSES = {
  created: 'Created',
  in_processing: 'In Processing',
  contract_signed: 'Contract Signed',
  preparation: 'Preparation',
  in_process: 'In Process',
  waiting: 'Waiting',
  installed: 'Installed',
  delivered: 'Delivered',
  completed: 'Completed',
  blocked: 'Blocked',
} as const;

export const USER_ROLES = {
  founder: 'Founder',
  director: 'Director',
  sales: 'Sales',
  warehouse: 'Warehouse',
  procurement: 'Procurement',
  logistics: 'Logistics',
  cash: 'Cash',
  brigadier: 'Brigadier',
  accounting: 'Accounting',
} as const;

export const EXPENSE_STATUSES = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cash_issued: 'Cash Issued',
  proof_submitted: 'Proof Submitted',
  closed: 'Closed',
} as const;

export const SUPPLY_ORDER_STATUSES = {
  pending_approval: 'Pending Approval',
  confirmed: 'Confirmed',
  in_transit: 'In Transit',
  delivered: 'Delivered',
} as const;
