export type ProjectStatus =
  | 'created'
  | 'in_processing'
  | 'contract_signed'
  | 'preparation'
  | 'in_process'
  | 'waiting'
  | 'installed'
  | 'delivered'
  | 'completed'
  | 'blocked';

export interface Client {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
}

export interface Contract {
  id?: string;
  contractNumber?: string;
  amount: number;
  advancePercent?: number;
  advanceAmount?: number;
  totalReceived: number;
  totalDebt?: number;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  signedAt?: string;
  payments?: Payment[];
}

export interface Payment {
  id: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
  notes?: string;
  createdAt: string;
}

export interface SiteSurvey {
  id: string;
  status: 'pending' | 'scheduled' | 'completed';
  scheduledDate?: string;
  completedDate?: string;
  roofType?: string;
  roofArea?: number;
  electricalCapacity?: number;
  notes?: string;
  photos?: SurveyPhoto[];
  brigadier?: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
  };
}

export interface SurveyPhoto {
  id: string;
  url: string;
  category: string;
}

export interface MaterialRequirement {
  id: string;
  category: string;
  quantity: number;
  specs?: Record<string, unknown>;
  status: 'pending' | 'approved' | 'ordered' | 'delivered';
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
}

export interface DeliveryRequest {
  id: string;
  status: 'pending' | 'approved' | 'in_transit' | 'delivered';
  createdAt: string;
  items: DeliveryItem[];
}

export interface DeliveryItem {
  id: string;
  category: string;
  quantity: number;
}

export interface StatusEvent {
  id: string;
  status: ProjectStatus;
  reason?: string;
  sourceRole: string;
  createdAt: string;
  user: {
    firstName: string;
    lastName: string;
    role: string;
  };
}

export interface ProjectBudget {
  id: string;
  estimatedCost: number;
  materialsCost: number;
  laborCost: number;
  transportCost: number;
  otherCost: number;
}

export interface FinancialSummary {
  id: string;
  totalRevenue: number;
  totalExpenses: number;
  profit: number;
  profitMargin: number;
}

export interface ExpenseRequest {
  id: string;
  amount: number;
  description: string;
  status: string;
  createdAt: string;
}

export interface InstallationReport {
  id: string;
  reportDate: string;
  workPerformed: string;
  materialsUsed: { category: string; quantity: number }[];
  progressPercent: number;
  photos?: { id: string; url: string }[];
}

export interface ProjectListItem {
  id: string;
  projectNumber: string;
  name: string;
  currentStatus: ProjectStatus;
  waitingReason: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  client: Client;
  contract: {
    amount: number;
    totalReceived: number;
    paymentStatus: 'unpaid' | 'partial' | 'paid';
  };
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

export interface Project extends ProjectListItem {
  waitingCategory: string | null;
  siteSurvey?: SiteSurvey;
  materialRequirements?: MaterialRequirement[];
  deliveryRequests?: DeliveryRequest[];
  statusEvents?: StatusEvent[];
  projectBudget?: ProjectBudget;
  financialSummary?: FinancialSummary;
  expenseRequests?: ExpenseRequest[];
  installationReports?: InstallationReport[];
  contract: Contract;
}

export interface ProjectsResponse {
  success: boolean;
  data: {
    projects: ProjectListItem[];
    total: number;
    page: number;
    limit: number;
  };
}

export interface ProjectResponse {
  success: boolean;
  data: Project;
}
