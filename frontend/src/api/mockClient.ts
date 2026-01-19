/**
 * Mock API Client
 * A comprehensive mock service engine that simulates Axios-like behavior
 * using MOCK_DATA_SOURCE for development and testing.
 */

import { MOCK_DATA_SOURCE } from './mockData';

// ============================================================================
// Types
// ============================================================================

// Project types for state management
interface ProjectClient {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address: string;
}

interface ProjectContract {
  id?: string;
  contractNumber?: string;
  amount: number;
  advancePercent?: number;
  advanceAmount?: number;
  totalReceived: number;
  totalDebt?: number;
  paymentStatus: 'unpaid' | 'partial' | 'paid';
  paymentTerms?: string;
  warrantyMonths?: number;
  signedAt?: string;
  createdAt?: string;
}

interface ProjectCreatedBy {
  id: string;
  firstName: string;
  lastName: string;
}

interface MutableProject {
  id: string;
  projectNumber: string;
  name: string;
  currentStatus: string;
  waitingReason: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  client: ProjectClient;
  contract: ProjectContract;
  createdBy: ProjectCreatedBy;
}

// Delivery types for state management
interface DeliveryItem {
  id: string;
  category: string;
  quantity: number;
}

interface DeliveryAssignee {
  id: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

interface DeliveryProject {
  id: string;
  name: string;
  projectNumber: string;
  client: {
    name: string;
    phone: string;
    address: string;
  };
}

interface MutableDelivery {
  id: string;
  projectId: string;
  status: 'pending' | 'approved' | 'assigned' | 'got' | 'gave' | 'confirmed';
  createdAt: string;
  gotAt?: string;
  gaveAt?: string;
  confirmedAt?: string;
  assignedTo?: DeliveryAssignee;
  project: DeliveryProject;
  items: DeliveryItem[];
}

// Supply Order types for state management
interface SupplyOrderItem {
  id: string;
  category: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

interface SupplyOrderSupplier {
  id: string;
  name: string;
  country: string;
}

interface SupplyOrderTracking {
  id: string;
  stage: string;
  stageDate: string;
  notes?: string;
}

interface MutableSupplyOrder {
  id: string;
  orderNumber: string;
  supplierId: string;
  status: string;
  totalCost: number;
  currency: string;
  advancePercent: number;
  advanceAmount: number;
  advancePaid: boolean;
  advancePaidAt?: string;
  finalAmount: number;
  finalPaid: boolean;
  finalPaidAt?: string;
  estimatedArrival?: string;
  createdAt: string;
  supplier: SupplyOrderSupplier;
  items: SupplyOrderItem[];
  tracking: SupplyOrderTracking[];
}

// Expense types for state management
interface ExpenseProof {
  id: string;
  url: string;
  type: string;
}

interface ExpenseRequester {
  firstName: string;
  lastName: string;
}

interface ExpenseApprover {
  firstName: string;
  lastName: string;
}

interface ExpenseProject {
  name: string;
}

interface MutableExpense {
  id: string;
  projectId?: string;
  amount: number;
  description: string;
  expenseType: string;
  category?: string;
  status: 'pending' | 'approved' | 'rejected' | 'cash_issued' | 'proof_submitted' | 'closed';
  proofRequired: boolean;
  proofDeadline?: string;
  proofSubmittedAt?: string;
  proofVerified?: boolean;
  cashIssuedAt?: string;
  approvedAt?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  closedAt?: string;
  createdAt: string;
  project?: ExpenseProject;
  requester: ExpenseRequester;
  approvedBy?: ExpenseApprover;
  proofs?: ExpenseProof[];
}

interface MockEndpoint {
  endpoint: string;
  method: string;
  path: string;
  request?: Record<string, unknown>;
  response: Record<string, unknown>;
  error?: boolean;
  roleContext?: string; // Role-specific endpoint context (e.g., "sales", "warehouse")
}

interface ApiRequestConfig {
  url?: string;
  method?: string;
  baseURL?: string;
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean>;
  data?: unknown;
  timeout?: number;
}

interface ApiResponse<T = unknown> {
  data: T;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  config: ApiRequestConfig;
}

interface ApiError extends Error {
  config: ApiRequestConfig;
  response?: ApiResponse;
  status?: number;
  code?: string;
  isAxiosError: boolean;
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

// ============================================================================
// Configuration
// ============================================================================

const SIMULATED_DELAY_MS = 300;
const DEBUG_MODE = import.meta.env.DEV;
const STORAGE_KEY = 'solar_crm_db';

// ============================================================================
// LocalStorage Persistence Types
// ============================================================================

interface PersistedState {
  version: number;
  projects: MutableProject[];
  projectCounter: number;
  deliveries: MutableDelivery[];
  supplyOrders: MutableSupplyOrder[];
  expenses: MutableExpense[];
  expenseCounter: number;
  lastUpdated: string;
}

// Current schema version - increment when data structure changes
const SCHEMA_VERSION = 2;

// ============================================================================
// Mock State Manager (Mutable State for CRUD Operations)
// ============================================================================

/**
 * Manages mutable state for mock data that needs to persist across requests.
 * This allows POST/PUT/DELETE operations to actually modify data.
 * State is persisted to localStorage to survive browser refreshes.
 */
class MockStateManager {
  private projects: MutableProject[] = [];
  private projectCounter: number = 6; // Start after existing projects (prj_005)
  private deliveries: MutableDelivery[] = [];
  private supplyOrders: MutableSupplyOrder[] = [];
  private expenses: MutableExpense[] = [];
  private expenseCounter: number = 7; // Start after existing expenses (exp_006)
  private initialized: boolean = false;

  constructor() {
    // Try to load from localStorage first
    const loaded = this.loadFromStorage();

    if (!loaded) {
      // No persisted data found, initialize from defaults
      this.initializeFromMockData();
      this.initializeDeliveries();
      this.initializeSupplyOrders();
      this.initializeExpenses();
      // Save the initial state
      this.persist();
    }
  }

  // =========================================================================
  // PERSISTENCE METHODS
  // =========================================================================

  /**
   * Load state from localStorage
   * Returns true if data was loaded successfully, false otherwise
   */
  private loadFromStorage(): boolean {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) {
        if (DEBUG_MODE) {
          console.log('[MockState] No persisted data found, will initialize from defaults');
        }
        return false;
      }

      const data: PersistedState = JSON.parse(stored);

      // Check schema version
      if (data.version !== SCHEMA_VERSION) {
        if (DEBUG_MODE) {
          console.log(`[MockState] Schema version mismatch (stored: ${data.version}, current: ${SCHEMA_VERSION}), reinitializing`);
        }
        localStorage.removeItem(STORAGE_KEY);
        return false;
      }

      // Load the data
      this.projects = data.projects || [];
      this.projectCounter = data.projectCounter || 6;
      this.deliveries = data.deliveries || [];
      this.supplyOrders = data.supplyOrders || [];
      this.expenses = data.expenses || [];
      this.expenseCounter = data.expenseCounter || 7;
      this.initialized = true;

      if (DEBUG_MODE) {
        console.log(`[MockState] Loaded from localStorage:`, {
          projects: this.projects.length,
          deliveries: this.deliveries.length,
          supplyOrders: this.supplyOrders.length,
          expenses: this.expenses.length,
          lastUpdated: data.lastUpdated,
        });
      }

      return true;
    } catch (error) {
      console.error('[MockState] Failed to load from localStorage:', error);
      localStorage.removeItem(STORAGE_KEY);
      return false;
    }
  }

  /**
   * Persist current state to localStorage
   */
  private persist(): void {
    try {
      const data: PersistedState = {
        version: SCHEMA_VERSION,
        projects: this.projects,
        projectCounter: this.projectCounter,
        deliveries: this.deliveries,
        supplyOrders: this.supplyOrders,
        expenses: this.expenses,
        expenseCounter: this.expenseCounter,
        lastUpdated: new Date().toISOString(),
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

      if (DEBUG_MODE) {
        console.log('[MockState] Persisted to localStorage:', {
          projects: this.projects.length,
          deliveries: this.deliveries.length,
          supplyOrders: this.supplyOrders.length,
          expenses: this.expenses.length,
        });
      }
    } catch (error) {
      console.error('[MockState] Failed to persist to localStorage:', error);
    }
  }

  /**
   * Reset all data to defaults (clears localStorage)
   */
  static resetToDefaults(): void {
    localStorage.removeItem(STORAGE_KEY);
    // Reload the page to reinitialize the mock state
    if (DEBUG_MODE) {
      console.log('[MockState] Data reset, please refresh the page');
    }
  }

  /**
   * Export current state (for debugging)
   */
  exportState(): PersistedState {
    return {
      version: SCHEMA_VERSION,
      projects: this.projects,
      projectCounter: this.projectCounter,
      deliveries: this.deliveries,
      supplyOrders: this.supplyOrders,
      expenses: this.expenses,
      expenseCounter: this.expenseCounter,
      lastUpdated: new Date().toISOString(),
    };
  }

  /**
   * Initialize state from MOCK_DATA_SOURCE
   */
  private initializeFromMockData(): void {
    if (this.initialized) return;

    // Find the GET /projects endpoint and extract initial data
    const projectsEndpoint = MOCK_DATA_SOURCE.find(
      (ep: Record<string, unknown>) =>
        ep.method === 'GET' && ep.path === '/projects' && !ep.roleContext
    ) as Record<string, unknown> | undefined;

    if (projectsEndpoint?.response) {
      const response = projectsEndpoint.response as Record<string, unknown>;
      const data = response.data as Record<string, unknown>;
      if (data?.projects && Array.isArray(data.projects)) {
        this.projects = [...(data.projects as MutableProject[])];
        // Find highest project number to set counter
        this.projects.forEach((p) => {
          const match = p.id.match(/prj_(\d+)/);
          if (match) {
            const num = parseInt(match[1], 10);
            if (num >= this.projectCounter) {
              this.projectCounter = num + 1;
            }
          }
        });
      }
    }

    this.initialized = true;
    if (DEBUG_MODE) {
      console.log(`[MockState] Initialized with ${this.projects.length} projects`);
    }
  }

  /**
   * Get all projects
   */
  getProjects(statusFilter?: string): { projects: MutableProject[]; total: number } {
    let filtered = [...this.projects];

    if (statusFilter) {
      filtered = filtered.filter((p) => p.currentStatus === statusFilter);
    }

    return {
      projects: filtered,
      total: filtered.length,
    };
  }

  /**
   * Get project by ID
   */
  getProject(id: string): MutableProject | undefined {
    return this.projects.find((p) => p.id === id);
  }

  /**
   * Create a new project (lead)
   */
  createProject(data: {
    name: string;
    clientName: string;
    clientPhone: string;
    clientEmail?: string;
    clientAddress: string;
  }): MutableProject {
    const now = new Date().toISOString();
    const projectNumber = `PRJ-2024-${String(this.projectCounter).padStart(4, '0')}`;
    const projectId = `prj_${String(this.projectCounter).padStart(3, '0')}`;
    const clientId = `cli_${String(this.projectCounter).padStart(3, '0')}`;

    const newProject: MutableProject = {
      id: projectId,
      projectNumber,
      name: data.name,
      currentStatus: 'created',
      waitingReason: null,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
      client: {
        id: clientId,
        name: data.clientName,
        phone: data.clientPhone,
        email: data.clientEmail,
        address: data.clientAddress,
      },
      contract: {
        amount: 0,
        totalReceived: 0,
        paymentStatus: 'unpaid',
      },
      createdBy: {
        id: 'usr_sales_001',
        firstName: 'Sardor',
        lastName: 'Alimov',
      },
    };

    this.projects.unshift(newProject); // Add to beginning of array
    this.projectCounter++;

    if (DEBUG_MODE) {
      console.log(`[MockState] Created project: ${projectId} - ${data.name}`);
    }

    // Persist to localStorage
    this.persist();

    return newProject;
  }

  /**
   * Create contract for a project
   */
  createContract(
    projectId: string,
    data: {
      amount: number;
      advancePercent: number;
      paymentTerms: string;
      warrantyMonths: number;
    }
  ): ProjectContract | null {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) return null;

    const now = new Date().toISOString();
    const contractNumber = `CNT-2024-${String(this.projectCounter).padStart(4, '0')}`;
    const contractId = `con_${String(this.projectCounter).padStart(3, '0')}`;
    const advanceAmount = Math.round((data.amount * data.advancePercent) / 100);

    const contract: ProjectContract = {
      id: contractId,
      contractNumber,
      amount: data.amount,
      advancePercent: data.advancePercent,
      advanceAmount,
      totalReceived: 0,
      totalDebt: data.amount,
      paymentStatus: 'unpaid',
      paymentTerms: data.paymentTerms,
      warrantyMonths: data.warrantyMonths,
      createdAt: now,
    };

    // Update project
    project.contract = contract;
    project.updatedAt = now;
    // Update status to in_processing if it was created
    if (project.currentStatus === 'created') {
      project.currentStatus = 'in_processing';
    }

    if (DEBUG_MODE) {
      console.log(`[MockState] Created contract for project ${projectId}: ${contractNumber}`);
    }

    // Persist to localStorage
    this.persist();

    return contract;
  }

  /**
   * Update project status
   */
  updateProjectStatus(
    projectId: string,
    status: string,
    reason?: string
  ): MutableProject | null {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) return null;

    project.currentStatus = status;
    project.waitingReason = status === 'waiting' ? reason || null : null;
    project.updatedAt = new Date().toISOString();

    if (status === 'completed') {
      project.completedAt = project.updatedAt;
    }

    if (DEBUG_MODE) {
      console.log(`[MockState] Updated project ${projectId} status to: ${status}`);
    }

    // Persist to localStorage
    this.persist();

    return project;
  }

  // =========================================================================
  // DELIVERY STATE MANAGEMENT
  // =========================================================================

  /**
   * Initialize deliveries with mock data
   */
  private initializeDeliveries(): void {
    this.deliveries = [
      {
        id: 'del_001',
        projectId: 'prj_001',
        status: 'approved',
        createdAt: '2024-02-15T10:00:00.000Z',
        project: {
          id: 'prj_001',
          name: 'Tashkent City Solar Installation',
          projectNumber: 'PRJ-2024-0001',
          client: {
            name: 'Anvar Sultanov',
            phone: '+998901111111',
            address: 'Tashkent, Chilanzar district, Block 5',
          },
        },
        items: [
          { id: 'item_001', category: 'solar_panels', quantity: 20 },
          { id: 'item_002', category: 'mounting_rails', quantity: 40 },
        ],
      },
      {
        id: 'del_002',
        projectId: 'prj_002',
        status: 'assigned',
        createdAt: '2024-02-16T09:00:00.000Z',
        assignedTo: {
          id: 'usr_logistics_001',
          firstName: 'Umid',
          lastName: 'Saidov',
          phone: '+998901234572',
        },
        project: {
          id: 'prj_002',
          name: 'Samarkand Hotel Solar System',
          projectNumber: 'PRJ-2024-0002',
          client: {
            name: 'Grand Samarkand Hotel',
            phone: '+998902222222',
            address: 'Samarkand, Registan Square area',
          },
        },
        items: [
          { id: 'item_003', category: 'inverters', quantity: 5 },
          { id: 'item_004', category: 'batteries', quantity: 10 },
        ],
      },
      {
        id: 'del_003',
        projectId: 'prj_003',
        status: 'got',
        createdAt: '2024-02-14T08:00:00.000Z',
        gotAt: '2024-02-17T10:30:00.000Z',
        assignedTo: {
          id: 'usr_logistics_001',
          firstName: 'Umid',
          lastName: 'Saidov',
          phone: '+998901234572',
        },
        project: {
          id: 'prj_003',
          name: 'Bukhara Residential Complex',
          projectNumber: 'PRJ-2024-0003',
          client: {
            name: 'Bukhara Development LLC',
            phone: '+998903333333',
            address: 'Bukhara, New District',
          },
        },
        items: [
          { id: 'item_005', category: 'solar_panels', quantity: 50 },
          { id: 'item_006', category: 'cables', quantity: 200 },
        ],
      },
      {
        id: 'del_004',
        projectId: 'prj_004',
        status: 'gave',
        createdAt: '2024-02-10T08:00:00.000Z',
        gotAt: '2024-02-12T09:00:00.000Z',
        gaveAt: '2024-02-12T15:00:00.000Z',
        assignedTo: {
          id: 'usr_logistics_001',
          firstName: 'Umid',
          lastName: 'Saidov',
          phone: '+998901234572',
        },
        project: {
          id: 'prj_004',
          name: 'Fergana Factory Installation',
          projectNumber: 'PRJ-2024-0004',
          client: {
            name: 'Fergana Textile Factory',
            phone: '+998904444444',
            address: 'Fergana, Industrial Zone',
          },
        },
        items: [
          { id: 'item_007', category: 'solar_panels', quantity: 100 },
          { id: 'item_008', category: 'inverters', quantity: 10 },
        ],
      },
      {
        id: 'del_005',
        projectId: 'prj_005',
        status: 'confirmed',
        createdAt: '2024-02-05T08:00:00.000Z',
        gotAt: '2024-02-06T09:00:00.000Z',
        gaveAt: '2024-02-06T14:00:00.000Z',
        confirmedAt: '2024-02-06T15:00:00.000Z',
        assignedTo: {
          id: 'usr_logistics_001',
          firstName: 'Umid',
          lastName: 'Saidov',
          phone: '+998901234572',
        },
        project: {
          id: 'prj_005',
          name: 'Namangan Office Building',
          projectNumber: 'PRJ-2024-0005',
          client: {
            name: 'Namangan Business Center',
            phone: '+998905555555',
            address: 'Namangan, Central District',
          },
        },
        items: [
          { id: 'item_009', category: 'solar_panels', quantity: 30 },
        ],
      },
    ];

    if (DEBUG_MODE) {
      console.log(`[MockState] Initialized with ${this.deliveries.length} deliveries`);
    }
  }

  /**
   * Get all deliveries with optional status filter
   */
  getDeliveries(statusFilter?: string): { deliveries: MutableDelivery[]; total: number } {
    let filtered = [...this.deliveries];

    if (statusFilter) {
      filtered = filtered.filter((d) => d.status === statusFilter);
    }

    return {
      deliveries: filtered,
      total: filtered.length,
    };
  }

  /**
   * Get delivery by ID
   */
  getDelivery(id: string): MutableDelivery | undefined {
    return this.deliveries.find((d) => d.id === id);
  }

  /**
   * Mark delivery as GOT (picked up)
   */
  markDeliveryGot(deliveryId: string): MutableDelivery | null {
    const delivery = this.deliveries.find((d) => d.id === deliveryId);
    if (!delivery) return null;

    delivery.status = 'got';
    delivery.gotAt = new Date().toISOString();

    if (DEBUG_MODE) {
      console.log(`[MockState] Delivery ${deliveryId} marked as GOT:`, delivery);
    }

    // Persist to localStorage
    this.persist();

    return delivery;
  }

  /**
   * Mark delivery as GAVE (delivered)
   */
  markDeliveryGave(deliveryId: string): MutableDelivery | null {
    const delivery = this.deliveries.find((d) => d.id === deliveryId);
    if (!delivery) return null;

    delivery.status = 'gave';
    delivery.gaveAt = new Date().toISOString();

    if (DEBUG_MODE) {
      console.log(`[MockState] Delivery ${deliveryId} marked as GAVE:`, delivery);
    }

    // Persist to localStorage
    this.persist();

    return delivery;
  }

  /**
   * Confirm delivery (by brigadier)
   */
  confirmDelivery(deliveryId: string): MutableDelivery | null {
    const delivery = this.deliveries.find((d) => d.id === deliveryId);
    if (!delivery) return null;

    delivery.status = 'confirmed';
    delivery.confirmedAt = new Date().toISOString();

    if (DEBUG_MODE) {
      console.log(`[MockState] Delivery ${deliveryId} confirmed:`, delivery);
    }

    // Persist to localStorage
    this.persist();

    return delivery;
  }

  // =========================================================================
  // SUPPLY ORDER STATE MANAGEMENT
  // =========================================================================

  /**
   * Initialize supply orders with mock data
   */
  private initializeSupplyOrders(): void {
    this.supplyOrders = [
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

    if (DEBUG_MODE) {
      console.log(`[MockState] Initialized with ${this.supplyOrders.length} supply orders`);
    }
  }

  /**
   * Get all supply orders with optional status filter
   */
  getSupplyOrders(statusFilter?: string): { orders: MutableSupplyOrder[]; total: number } {
    let filtered = [...this.supplyOrders];

    if (statusFilter) {
      filtered = filtered.filter((o) => o.status === statusFilter);
    }

    return {
      orders: filtered,
      total: filtered.length,
    };
  }

  /**
   * Get supply order by ID
   */
  getSupplyOrder(id: string): MutableSupplyOrder | undefined {
    return this.supplyOrders.find((o) => o.id === id);
  }

  /**
   * Mark advance payment (30%) as paid
   */
  payAdvance(orderId: string): MutableSupplyOrder | null {
    const order = this.supplyOrders.find((o) => o.id === orderId);
    if (!order) return null;

    order.advancePaid = true;
    order.advancePaidAt = new Date().toISOString();

    // Update status to confirmed if it was pending_approval
    if (order.status === 'pending_approval') {
      order.status = 'confirmed';
    }

    if (DEBUG_MODE) {
      console.log(`[MockState] Supply order ${orderId} advance paid:`, order);
    }

    // Persist to localStorage
    this.persist();

    return order;
  }

  /**
   * Mark final payment (70%) as paid
   */
  payFinal(orderId: string): MutableSupplyOrder | null {
    const order = this.supplyOrders.find((o) => o.id === orderId);
    if (!order) return null;

    // Can only pay final if advance is already paid
    if (!order.advancePaid) {
      if (DEBUG_MODE) {
        console.log(`[MockState] Cannot pay final for ${orderId}: advance not paid`);
      }
      return null;
    }

    order.finalPaid = true;
    order.finalPaidAt = new Date().toISOString();

    if (DEBUG_MODE) {
      console.log(`[MockState] Supply order ${orderId} final paid:`, order);
    }

    // Persist to localStorage
    this.persist();

    return order;
  }

  // =========================================================================
  // EXPENSE STATE MANAGEMENT
  // =========================================================================

  /**
   * Initialize expenses with mock data
   */
  private initializeExpenses(): void {
    this.expenses = [
      {
        id: 'exp_001',
        projectId: 'prj_001',
        amount: 500000,
        description: 'Transport fuel for delivery',
        expenseType: 'transport',
        status: 'closed',
        proofRequired: true,
        proofSubmittedAt: '2024-02-02T10:00:00.000Z',
        proofVerified: true,
        createdAt: '2024-02-01T11:00:00.000Z',
        project: { name: 'Tashkent City Solar Installation' },
        requester: { firstName: 'Umid', lastName: 'Saidov' },
      },
      {
        id: 'exp_002',
        projectId: 'prj_001',
        amount: 200000,
        description: 'Installation tools purchase',
        expenseType: 'tools',
        status: 'cash_issued',
        proofRequired: true,
        proofDeadline: '2024-02-20T11:00:00.000Z',
        cashIssuedAt: '2024-02-17T14:00:00.000Z',
        createdAt: '2024-02-17T11:00:00.000Z',
        project: { name: 'Tashkent City Solar Installation' },
        requester: { firstName: 'Temur', lastName: 'Ergashev' },
      },
      {
        id: 'exp_003',
        projectId: 'prj_002',
        amount: 300000,
        description: 'Materials transport',
        expenseType: 'transport',
        status: 'proof_submitted',
        proofRequired: true,
        proofSubmittedAt: '2024-02-14T10:00:00.000Z',
        createdAt: '2024-02-12T10:00:00.000Z',
        project: { name: 'Samarkand Hotel Solar System' },
        requester: { firstName: 'Umid', lastName: 'Saidov' },
        proofs: [{ id: 'proof_001', url: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400', type: 'receipt' }],
      },
      {
        id: 'exp_004',
        projectId: 'prj_003',
        amount: 150000,
        description: 'Worker meals',
        expenseType: 'food',
        status: 'pending',
        proofRequired: true,
        createdAt: '2024-02-17T16:00:00.000Z',
        project: { name: 'Bukhara Residential Complex' },
        requester: { firstName: 'Temur', lastName: 'Ergashev' },
      },
      {
        id: 'exp_005',
        projectId: 'prj_001',
        amount: 450000,
        description: 'Electrical components',
        expenseType: 'materials',
        status: 'pending',
        proofRequired: true,
        createdAt: '2024-02-18T09:00:00.000Z',
        project: { name: 'Tashkent City Solar Installation' },
        requester: { firstName: 'Jasur', lastName: 'Karimov' },
      },
      {
        id: 'exp_006',
        projectId: 'prj_002',
        amount: 250000,
        description: 'Safety equipment',
        expenseType: 'tools',
        status: 'approved',
        proofRequired: true,
        createdAt: '2024-02-16T14:00:00.000Z',
        project: { name: 'Samarkand Hotel Solar System' },
        requester: { firstName: 'Dilshod', lastName: 'Nazarov' },
        approvedBy: { firstName: 'Nodira', lastName: 'Yusupova' },
      },
    ];

    if (DEBUG_MODE) {
      console.log(`[MockState] Initialized with ${this.expenses.length} expenses`);
    }
  }

  /**
   * Get all expenses with optional status filter
   */
  getExpenses(statusFilter?: string): { expenses: MutableExpense[]; total: number } {
    let filtered = [...this.expenses];

    if (statusFilter) {
      filtered = filtered.filter((e) => e.status === statusFilter);
    }

    return {
      expenses: filtered,
      total: filtered.length,
    };
  }

  /**
   * Get expense by ID
   */
  getExpense(id: string): MutableExpense | undefined {
    return this.expenses.find((e) => e.id === id);
  }

  /**
   * Create a new expense request
   */
  createExpense(data: {
    amount: number;
    category: string;
    description: string;
    expenseType: string;
    projectId?: string;
  }): MutableExpense {
    const now = new Date().toISOString();
    const expenseId = `exp_${String(this.expenseCounter).padStart(3, '0')}`;

    const newExpense: MutableExpense = {
      id: expenseId,
      projectId: data.projectId,
      amount: data.amount,
      description: data.description,
      expenseType: data.expenseType,
      category: data.category,
      status: 'pending',
      proofRequired: true,
      createdAt: now,
      project: data.projectId ? { name: 'Project' } : undefined,
      requester: { firstName: 'Current', lastName: 'User' },
    };

    this.expenses.unshift(newExpense);
    this.expenseCounter++;

    if (DEBUG_MODE) {
      console.log(`[MockState] Created expense: ${expenseId}`, newExpense);
    }

    this.persist();
    return newExpense;
  }

  /**
   * Approve an expense
   */
  approveExpense(expenseId: string): MutableExpense | null {
    const expense = this.expenses.find((e) => e.id === expenseId);
    if (!expense) return null;

    expense.status = 'approved';
    expense.approvedAt = new Date().toISOString();
    expense.approvedBy = { firstName: 'Nodira', lastName: 'Yusupova' };

    if (DEBUG_MODE) {
      console.log(`[MockState] Expense ${expenseId} approved:`, expense);
    }

    this.persist();
    return expense;
  }

  /**
   * Reject an expense
   */
  rejectExpense(expenseId: string, reason: string): MutableExpense | null {
    const expense = this.expenses.find((e) => e.id === expenseId);
    if (!expense) return null;

    expense.status = 'rejected';
    expense.rejectedAt = new Date().toISOString();
    expense.rejectionReason = reason;

    if (DEBUG_MODE) {
      console.log(`[MockState] Expense ${expenseId} rejected:`, expense);
    }

    this.persist();
    return expense;
  }

  /**
   * Issue cash for an approved expense
   */
  issueCash(expenseId: string): MutableExpense | null {
    const expense = this.expenses.find((e) => e.id === expenseId);
    if (!expense || expense.status !== 'approved') return null;

    expense.status = 'cash_issued';
    expense.cashIssuedAt = new Date().toISOString();
    // Set proof deadline to 3 days from now
    expense.proofDeadline = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

    if (DEBUG_MODE) {
      console.log(`[MockState] Cash issued for expense ${expenseId}:`, expense);
    }

    this.persist();
    return expense;
  }

  /**
   * Submit proof for an expense
   */
  submitProof(expenseId: string, proofUrl: string, proofType: string): MutableExpense | null {
    const expense = this.expenses.find((e) => e.id === expenseId);
    if (!expense || expense.status !== 'cash_issued') return null;

    expense.status = 'proof_submitted';
    expense.proofSubmittedAt = new Date().toISOString();
    expense.proofs = expense.proofs || [];
    expense.proofs.push({
      id: `proof_${Date.now()}`,
      url: proofUrl,
      type: proofType,
    });

    if (DEBUG_MODE) {
      console.log(`[MockState] Proof submitted for expense ${expenseId}:`, expense);
    }

    this.persist();
    return expense;
  }

  /**
   * Verify proof and close expense
   */
  verifyProof(expenseId: string): MutableExpense | null {
    const expense = this.expenses.find((e) => e.id === expenseId);
    if (!expense || expense.status !== 'proof_submitted') return null;

    expense.status = 'closed';
    expense.proofVerified = true;
    expense.closedAt = new Date().toISOString();

    if (DEBUG_MODE) {
      console.log(`[MockState] Proof verified for expense ${expenseId}:`, expense);
    }

    this.persist();
    return expense;
  }

  /**
   * Reject proof (requires re-upload)
   */
  rejectProof(expenseId: string, reason: string): MutableExpense | null {
    const expense = this.expenses.find((e) => e.id === expenseId);
    if (!expense || expense.status !== 'proof_submitted') return null;

    expense.status = 'cash_issued';
    expense.proofs = []; // Clear proofs so they need to re-upload
    expense.proofSubmittedAt = undefined;

    if (DEBUG_MODE) {
      console.log(`[MockState] Proof rejected for expense ${expenseId}, reason: ${reason}`);
    }

    this.persist();
    return expense;
  }
}

// Global state manager instance
const mockState = new MockStateManager();

// ============================================================================
// Global Reset Function (for debugging/testing)
// ============================================================================

/**
 * Reset all mock data to defaults
 * Call this from browser console: window.resetSolarCRM()
 */
export function resetMockData(): void {
  MockStateManager.resetToDefaults();
  console.log('[MockState] Data has been reset. Refresh the page to see changes.');
}

// Expose reset function globally for easy access from browser console
if (typeof window !== 'undefined') {
  (window as unknown as { resetSolarCRM: typeof resetMockData }).resetSolarCRM = resetMockData;
}

// ============================================================================
// Mock Data Parser
// ============================================================================

/**
 * Parse and index the mock data for efficient lookups
 */
class MockDataParser {
  private endpoints: MockEndpoint[];
  private patternCache: Map<string, RegExp> = new Map();

  constructor(data: unknown[]) {
    this.endpoints = data as MockEndpoint[];
    if (DEBUG_MODE) {
      console.log(`[MockClient] Initialized with ${this.endpoints.length} endpoints`);
    }
  }

  /**
   * Extract the path pattern from the endpoint string
   * e.g., "GET /projects/:id" -> "/projects/:id"
   * e.g., "POST /auth/login (director)" -> "/auth/login"
   */
  private extractPathPattern(endpoint: string): string {
    // Remove HTTP method prefix
    const withoutMethod = endpoint.replace(/^(GET|POST|PUT|PATCH|DELETE)\s+/, '');
    // Remove parenthetical descriptions like "(director)" or "(filtered by status)"
    const withoutDescription = withoutMethod.replace(/\s*\(.*\)\s*$/, '');
    return withoutDescription.trim();
  }

  /**
   * Convert a path pattern with :params to a regex
   * e.g., "/projects/:id" -> /^\/projects\/([^\/]+)$/
   */
  private patternToRegex(pattern: string): RegExp {
    // Check cache first
    const cached = this.patternCache.get(pattern);
    if (cached) return cached;

    // Remove query string from pattern
    const pathOnly = pattern.split('?')[0];

    // Escape special regex characters except :param patterns
    let regexStr = pathOnly
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      // Replace :param with capture group
      .replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, '([^/]+)');

    const regex = new RegExp(`^${regexStr}$`);
    this.patternCache.set(pattern, regex);
    return regex;
  }

  /**
   * Extract path parameters from a URL using a pattern
   */
  private extractPathParams(pattern: string, url: string): Record<string, string> | null {
    const regex = this.patternToRegex(pattern);
    const pathOnly = url.split('?')[0];
    const match = pathOnly.match(regex);

    if (!match) return null;

    const params: Record<string, string> = {};
    const paramNames = pattern.match(/:([a-zA-Z_][a-zA-Z0-9_]*)/g) || [];

    paramNames.forEach((param, index) => {
      const name = param.slice(1); // Remove leading ':'
      params[name] = match[index + 1];
    });

    return params;
  }

  /**
   * Parse query string from URL
   */
  private parseQueryString(url: string): Record<string, string> {
    const queryIndex = url.indexOf('?');
    if (queryIndex === -1) return {};

    const queryString = url.slice(queryIndex + 1);
    const params: Record<string, string> = {};

    queryString.split('&').forEach((pair) => {
      const [key, value] = pair.split('=');
      if (key) {
        params[decodeURIComponent(key)] = value ? decodeURIComponent(value) : '';
      }
    });

    return params;
  }

  /**
   * Check if request body matches (for POST/PUT/PATCH with specific request bodies)
   */
  private requestBodyMatches(
    endpointRequest: Record<string, unknown> | undefined,
    requestData: unknown
  ): boolean {
    // If endpoint doesn't specify a request body, it matches anything
    if (!endpointRequest) return true;
    // If endpoint specifies request but none provided, still allow match
    if (!requestData) return true;

    // For login endpoints, match by email
    if (endpointRequest.email && typeof requestData === 'object' && requestData !== null) {
      const data = requestData as Record<string, unknown>;
      return endpointRequest.email === data.email;
    }

    return true;
  }

  /**
   * Find matching endpoint for a request
   */
  findMatch(
    method: HttpMethod,
    url: string,
    requestData?: unknown
  ): { endpoint: MockEndpoint; pathParams: Record<string, string> } | null {
    const normalizedMethod = method.toUpperCase();
    const urlPath = url.split('?')[0];
    const queryParams = this.parseQueryString(url);
    const requestedRole = queryParams.role; // Get role from query params

    // Helper to check if endpoint matches requested role
    const roleMatches = (endpoint: MockEndpoint): boolean => {
      // If no role requested, prefer endpoints without roleContext
      if (!requestedRole) {
        return !endpoint.roleContext;
      }
      // If role is requested, match endpoints with that roleContext
      return endpoint.roleContext === requestedRole;
    };

    // Phase 1: Exact path match with role context (highest priority)
    // First try to find role-specific endpoint
    if (requestedRole) {
      for (const endpoint of this.endpoints) {
        if (endpoint.method.toUpperCase() !== normalizedMethod) continue;
        if (endpoint.error) continue;

        const endpointPath = endpoint.path.split('?')[0];

        if (endpointPath === urlPath && endpoint.roleContext === requestedRole) {
          if (this.requestBodyMatches(endpoint.request, requestData)) {
            return { endpoint, pathParams: {} };
          }
        }
      }
    }

    // Phase 2: Exact path match without role context (fallback)
    for (const endpoint of this.endpoints) {
      if (endpoint.method.toUpperCase() !== normalizedMethod) continue;
      if (endpoint.error) continue;

      const endpointPath = endpoint.path.split('?')[0];

      // Exact match - prefer non-role-specific endpoints if no role requested
      if (endpointPath === urlPath && !endpoint.roleContext) {
        if (this.requestBodyMatches(endpoint.request, requestData)) {
          return { endpoint, pathParams: {} };
        }
      }
    }

    // Phase 3: Pattern matching with dynamic parameters (role-specific first)
    if (requestedRole) {
      for (const endpoint of this.endpoints) {
        if (endpoint.method.toUpperCase() !== normalizedMethod) continue;
        if (endpoint.error) continue;
        if (endpoint.roleContext !== requestedRole) continue;

        const pattern = this.extractPathPattern(endpoint.endpoint);
        if (!pattern.includes(':')) continue;

        const pathParams = this.extractPathParams(pattern, url);
        if (pathParams && this.requestBodyMatches(endpoint.request, requestData)) {
          return { endpoint, pathParams };
        }
      }
    }

    // Phase 4: Pattern matching without role context
    for (const endpoint of this.endpoints) {
      if (endpoint.method.toUpperCase() !== normalizedMethod) continue;
      if (endpoint.error) continue;
      if (endpoint.roleContext) continue; // Skip role-specific endpoints

      const pattern = this.extractPathPattern(endpoint.endpoint);
      if (!pattern.includes(':')) continue;

      const pathParams = this.extractPathParams(pattern, url);
      if (pathParams && this.requestBodyMatches(endpoint.request, requestData)) {
        return { endpoint, pathParams };
      }
    }

    // Phase 5: Fallback - try matching any endpoint (regardless of role)
    for (const endpoint of this.endpoints) {
      if (endpoint.method.toUpperCase() !== normalizedMethod) continue;
      if (endpoint.error) continue;

      const pattern = this.extractPathPattern(endpoint.endpoint);
      const patternPath = pattern.split('?')[0];

      const pathParams = this.extractPathParams(patternPath, urlPath);
      if (pathParams && this.requestBodyMatches(endpoint.request, requestData)) {
        return { endpoint, pathParams };
      }
    }

    return null;
  }

  /**
   * Get all endpoints (for debugging)
   */
  getAllEndpoints(): MockEndpoint[] {
    return [...this.endpoints];
  }
}

// ============================================================================
// API Client Implementation
// ============================================================================

/**
 * Create an Axios-like error object
 */
function createApiError(
  message: string,
  config: ApiRequestConfig,
  status?: number,
  response?: ApiResponse
): ApiError {
  const error = new Error(message) as ApiError;
  error.config = config;
  error.status = status;
  error.response = response;
  error.isAxiosError = true;
  error.code = status === 404 ? 'ERR_NOT_FOUND' : 'ERR_BAD_REQUEST';
  return error;
}

/**
 * Simulate network delay
 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Determine HTTP status code from endpoint
 */
function getStatusCode(endpoint: MockEndpoint, method: HttpMethod): number {
  if (endpoint.error) {
    const errorCode = (endpoint.response as Record<string, unknown>)?.error as
      | Record<string, unknown>
      | undefined;
    const code = errorCode?.code as string | undefined;

    switch (code) {
      case 'UNAUTHORIZED':
        return 401;
      case 'FORBIDDEN':
        return 403;
      case 'NOT_FOUND':
        return 404;
      case 'BAD_REQUEST':
        return 400;
      case 'VALIDATION_ERROR':
        return 422;
      default:
        return 500;
    }
  }

  // Success codes
  if (method === 'POST') return 201;
  if (method === 'DELETE') return 204;
  return 200;
}

/**
 * Get status text for HTTP status code
 */
function getStatusText(status: number): string {
  const statusTexts: Record<number, string> = {
    200: 'OK',
    201: 'Created',
    204: 'No Content',
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    422: 'Unprocessable Entity',
    500: 'Internal Server Error',
  };
  return statusTexts[status] || 'Unknown';
}

// Initialize the parser with mock data
const mockParser = new MockDataParser(MOCK_DATA_SOURCE);

// ============================================================================
// State-Aware Request Handlers
// ============================================================================

/**
 * Handle requests that need to use mutable state
 * Returns null if the request should be handled by the static mock data
 */
function handleStatefulRequest<T>(
  method: HttpMethod,
  url: string,
  config: ApiRequestConfig
): T | null {
  const pathOnly = url.split('?')[0];
  const queryParams = parseQueryString(url);
  const data = config.data as Record<string, unknown> | undefined;

  // GET /projects - Return from mutable state
  if (method === 'GET' && pathOnly === '/projects') {
    const statusFilter = queryParams.status;
    const result = mockState.getProjects(statusFilter);
    return {
      success: true,
      data: {
        projects: result.projects,
        total: result.total,
        page: 1,
        limit: 20,
      },
    } as T;
  }

  // GET /projects/:id - Return from mutable state
  const projectDetailMatch = pathOnly.match(/^\/projects\/([^/]+)$/);
  if (method === 'GET' && projectDetailMatch) {
    const projectId = projectDetailMatch[1];
    // Skip if this is a sub-resource (like /projects/:id/contract)
    if (!projectId.includes('/')) {
      const project = mockState.getProject(projectId);
      if (project) {
        return {
          success: true,
          data: project,
        } as T;
      }
    }
  }

  // POST /projects - Create new lead
  if (method === 'POST' && pathOnly === '/projects') {
    if (data) {
      const newProject = mockState.createProject({
        name: data.name as string,
        clientName: data.clientName as string,
        clientPhone: data.clientPhone as string,
        clientEmail: data.clientEmail as string | undefined,
        clientAddress: data.clientAddress as string,
      });
      return {
        success: true,
        data: newProject,
        message: 'Project created successfully',
      } as T;
    }
  }

  // POST /projects/:id/contract - Create contract
  const contractMatch = pathOnly.match(/^\/projects\/([^/]+)\/contract$/);
  if (method === 'POST' && contractMatch) {
    const projectId = contractMatch[1];
    if (data) {
      const contract = mockState.createContract(projectId, {
        amount: data.amount as number,
        advancePercent: data.advancePercent as number,
        paymentTerms: data.paymentTerms as string,
        warrantyMonths: data.warrantyMonths as number,
      });
      if (contract) {
        return {
          success: true,
          data: {
            ...contract,
            projectId,
          },
          message: 'Contract created',
        } as T;
      }
    }
  }

  // POST /projects/:id/status - Update project status
  const statusMatch = pathOnly.match(/^\/projects\/([^/]+)\/status$/);
  if (method === 'POST' && statusMatch) {
    const projectId = statusMatch[1];
    if (data) {
      const project = mockState.updateProjectStatus(
        projectId,
        data.status as string,
        data.reason as string | undefined
      );
      if (project) {
        return {
          success: true,
          data: project,
          message: 'Project status updated',
        } as T;
      }
    }
  }

  // =========================================================================
  // DELIVERY ENDPOINTS
  // =========================================================================

  // GET /deliveries - Return from mutable state
  if (method === 'GET' && pathOnly === '/deliveries') {
    const statusFilter = queryParams.status;
    const result = mockState.getDeliveries(statusFilter);
    return {
      success: true,
      data: result.deliveries,
      total: result.total,
    } as T;
  }

  // GET /deliveries/:id - Return from mutable state
  const deliveryDetailMatch = pathOnly.match(/^\/deliveries\/([^/]+)$/);
  if (method === 'GET' && deliveryDetailMatch) {
    const deliveryId = deliveryDetailMatch[1];
    // Skip if this is a sub-resource (like /deliveries/:id/got)
    if (!deliveryId.includes('/')) {
      const delivery = mockState.getDelivery(deliveryId);
      if (delivery) {
        return {
          success: true,
          data: delivery,
        } as T;
      }
    }
  }

  // POST /deliveries/:id/got - Mark as picked up
  const gotMatch = pathOnly.match(/^\/deliveries\/([^/]+)\/got$/);
  if (method === 'POST' && gotMatch) {
    const deliveryId = gotMatch[1];
    const delivery = mockState.markDeliveryGot(deliveryId);
    if (delivery) {
      console.log('[MockClient] Delivery marked as GOT:', delivery);
      return {
        success: true,
        data: delivery,
        message: 'Delivery picked up',
      } as T;
    }
  }

  // POST /deliveries/:id/gave - Mark as delivered
  const gaveMatch = pathOnly.match(/^\/deliveries\/([^/]+)\/gave$/);
  if (method === 'POST' && gaveMatch) {
    const deliveryId = gaveMatch[1];
    const delivery = mockState.markDeliveryGave(deliveryId);
    if (delivery) {
      console.log('[MockClient] Delivery marked as GAVE:', delivery);
      return {
        success: true,
        data: delivery,
        message: 'Delivery completed',
      } as T;
    }
  }

  // POST /deliveries/:id/confirm - Confirm receipt
  const confirmMatch = pathOnly.match(/^\/deliveries\/([^/]+)\/confirm$/);
  if (method === 'POST' && confirmMatch) {
    const deliveryId = confirmMatch[1];
    const delivery = mockState.confirmDelivery(deliveryId);
    if (delivery) {
      console.log('[MockClient] Delivery confirmed:', delivery);
      return {
        success: true,
        data: delivery,
        message: 'Delivery confirmed',
      } as T;
    }
  }

  // =========================================================================
  // SUPPLY ORDER ENDPOINTS
  // =========================================================================

  // GET /supply-orders - Return from mutable state
  if (method === 'GET' && pathOnly === '/supply-orders') {
    const statusFilter = queryParams.status;
    const result = mockState.getSupplyOrders(statusFilter);
    return {
      success: true,
      data: result.orders,
      total: result.total,
    } as T;
  }

  // GET /supply-orders/:id - Return from mutable state
  const supplyOrderDetailMatch = pathOnly.match(/^\/supply-orders\/([^/]+)$/);
  if (method === 'GET' && supplyOrderDetailMatch) {
    const orderId = supplyOrderDetailMatch[1];
    // Skip if this is a sub-resource (like /supply-orders/:id/pay-advance)
    if (!orderId.includes('/')) {
      const order = mockState.getSupplyOrder(orderId);
      if (order) {
        return {
          success: true,
          data: order,
        } as T;
      }
    }
  }

  // POST /supply-orders/:id/pay-advance - Mark advance payment as paid
  const payAdvanceMatch = pathOnly.match(/^\/supply-orders\/([^/]+)\/pay-advance$/);
  if (method === 'POST' && payAdvanceMatch) {
    const orderId = payAdvanceMatch[1];
    const order = mockState.payAdvance(orderId);
    if (order) {
      console.log('[MockClient] Supply order advance paid:', order);
      return {
        success: true,
        data: order,
        message: 'Advance payment recorded',
      } as T;
    }
  }

  // POST /supply-orders/:id/pay-final - Mark final payment as paid
  const payFinalMatch = pathOnly.match(/^\/supply-orders\/([^/]+)\/pay-final$/);
  if (method === 'POST' && payFinalMatch) {
    const orderId = payFinalMatch[1];
    const order = mockState.payFinal(orderId);
    if (order) {
      console.log('[MockClient] Supply order final paid:', order);
      return {
        success: true,
        data: order,
        message: 'Final payment recorded',
      } as T;
    }
  }

  // =========================================================================
  // CASH BALANCE & EXPENSE ENDPOINTS
  // =========================================================================

  // GET /cash/balance - Return cash balance data
  if (method === 'GET' && pathOnly === '/cash/balance') {
    return {
      success: true,
      data: {
        currentBalance: 15000000,
        totalIncome: 50000000,
        totalExpenses: 35000000,
        pendingPayments: 2500000,
        lastUpdated: new Date().toISOString(),
      },
    } as T;
  }

  // GET /expenses - Return from mutable state
  if (method === 'GET' && pathOnly === '/expenses') {
    const statusFilter = queryParams.status;
    const result = mockState.getExpenses(statusFilter);
    return {
      success: true,
      data: result.expenses,
      total: result.total,
    } as T;
  }

  // GET /expenses/:id - Return single expense from mutable state
  const expenseDetailMatch = pathOnly.match(/^\/expenses\/([^/]+)$/);
  if (method === 'GET' && expenseDetailMatch) {
    const expenseId = expenseDetailMatch[1];
    // Skip if this is a sub-resource
    if (!expenseId.includes('/')) {
      const expense = mockState.getExpense(expenseId);
      if (expense) {
        return {
          success: true,
          data: expense,
        } as T;
      }
    }
  }

  // POST /expenses - Create new expense request
  if (method === 'POST' && pathOnly === '/expenses') {
    console.log('[MockClient] Creating new expense:', data);
    const newExpense = mockState.createExpense({
      amount: (data?.amount as number) || 0,
      category: (data?.category as string) || 'other',
      description: (data?.description as string) || '',
      expenseType: (data?.expenseType as string) || 'small_expense',
      projectId: data?.projectId as string | undefined,
    });
    return {
      success: true,
      data: newExpense,
      message: 'Expense request created',
    } as T;
  }

  // POST /expenses/:id/approve - Approve expense
  const approveExpenseMatch = pathOnly.match(/^\/expenses\/([^/]+)\/approve$/);
  if (method === 'POST' && approveExpenseMatch) {
    const expenseId = approveExpenseMatch[1];
    const expense = mockState.approveExpense(expenseId);
    if (expense) {
      console.log('[MockClient] Expense approved:', expense);
      return {
        success: true,
        data: expense,
        message: 'Expense approved',
      } as T;
    }
  }

  // POST /expenses/:id/reject - Reject expense
  const rejectExpenseMatch = pathOnly.match(/^\/expenses\/([^/]+)\/reject$/);
  if (method === 'POST' && rejectExpenseMatch) {
    const expenseId = rejectExpenseMatch[1];
    const reason = (data?.reason as string) || 'No reason provided';
    const expense = mockState.rejectExpense(expenseId, reason);
    if (expense) {
      console.log('[MockClient] Expense rejected:', expense);
      return {
        success: true,
        data: expense,
        message: 'Expense rejected',
      } as T;
    }
  }

  // POST /expenses/:id/issue-cash - Issue cash for expense
  const issueCashMatch = pathOnly.match(/^\/expenses\/([^/]+)\/issue-cash$/);
  if (method === 'POST' && issueCashMatch) {
    const expenseId = issueCashMatch[1];
    const expense = mockState.issueCash(expenseId);
    if (expense) {
      console.log('[MockClient] Cash issued for expense:', expense);
      return {
        success: true,
        data: expense,
        message: 'Cash issued',
      } as T;
    }
  }

  // POST /expenses/:id/proof - Submit proof
  const submitProofMatch = pathOnly.match(/^\/expenses\/([^/]+)\/proof$/);
  if (method === 'POST' && submitProofMatch) {
    const expenseId = submitProofMatch[1];
    const proofUrl = (data?.proofUrl as string) || '/uploads/receipt.jpg';
    const proofType = (data?.proofType as string) || 'receipt';
    const expense = mockState.submitProof(expenseId, proofUrl, proofType);
    if (expense) {
      console.log('[MockClient] Proof submitted for expense:', expense);
      return {
        success: true,
        data: expense,
        message: 'Proof submitted',
      } as T;
    }
  }

  // POST /expenses/:id/verify-proof - Verify proof and close expense
  const verifyProofMatch = pathOnly.match(/^\/expenses\/([^/]+)\/verify-proof$/);
  if (method === 'POST' && verifyProofMatch) {
    const expenseId = verifyProofMatch[1];
    const expense = mockState.verifyProof(expenseId);
    if (expense) {
      console.log('[MockClient] Proof verified for expense:', expense);
      return {
        success: true,
        data: expense,
        message: 'Expense verified and closed',
      } as T;
    }
  }

  // POST /expenses/:id/reject-proof - Reject proof
  const rejectProofMatch = pathOnly.match(/^\/expenses\/([^/]+)\/reject-proof$/);
  if (method === 'POST' && rejectProofMatch) {
    const expenseId = rejectProofMatch[1];
    const reason = (data?.reason as string) || 'No reason provided';
    const expense = mockState.rejectProof(expenseId, reason);
    if (expense) {
      console.log('[MockClient] Proof rejected for expense:', expense);
      return {
        success: true,
        data: expense,
        message: 'Proof rejected, please re-upload',
      } as T;
    }
  }

  // Return null to indicate this request should use static mock data
  return null;
}

/**
 * Parse query string from URL
 */
function parseQueryString(url: string): Record<string, string> {
  const queryIndex = url.indexOf('?');
  if (queryIndex === -1) return {};

  const queryString = url.slice(queryIndex + 1);
  const params: Record<string, string> = {};

  queryString.split('&').forEach((pair) => {
    const [key, value] = pair.split('=');
    if (key) {
      params[decodeURIComponent(key)] = value ? decodeURIComponent(value) : '';
    }
  });

  return params;
}

/**
 * Core request handler
 */
async function makeRequest<T = unknown>(
  method: HttpMethod,
  url: string,
  config: ApiRequestConfig = {}
): Promise<ApiResponse<T>> {
  const fullConfig: ApiRequestConfig = {
    url,
    method,
    ...config,
  };

  // Build full URL with base URL
  let fullUrl = url;
  if (config.baseURL && !url.startsWith('http')) {
    fullUrl = `${config.baseURL.replace(/\/$/, '')}/${url.replace(/^\//, '')}`;
  }

  // Add query params to URL if provided
  if (config.params && Object.keys(config.params).length > 0) {
    const searchParams = new URLSearchParams();
    Object.entries(config.params).forEach(([key, value]) => {
      searchParams.append(key, String(value));
    });
    const separator = fullUrl.includes('?') ? '&' : '?';
    fullUrl = `${fullUrl}${separator}${searchParams.toString()}`;
  }

  if (DEBUG_MODE) {
    console.log(`[MockClient] ${method} ${fullUrl}`, config.data || '');
  }

  // Simulate network latency
  await delay(SIMULATED_DELAY_MS);

  // First, try to handle with stateful handlers
  const statefulResult = handleStatefulRequest<T>(method, fullUrl, config);
  if (statefulResult !== null) {
    const status = method === 'POST' ? 201 : 200;
    const statusText = getStatusText(status);

    if (DEBUG_MODE) {
      console.log(`[MockClient] ${status} ${statusText} (stateful)`, statefulResult);
    }

    return {
      data: statefulResult,
      status,
      statusText,
      headers: {
        'content-type': 'application/json',
        'x-mock-stateful': 'true',
      },
      config: fullConfig,
    };
  }

  // Fall back to static mock data matching
  const match = mockParser.findMatch(method, fullUrl, config.data);

  if (!match) {
    // Create 404 error response
    const notFoundResponse: ApiResponse = {
      data: {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: `No endpoint found for ${method} ${fullUrl}`,
        },
      },
      status: 404,
      statusText: 'Not Found',
      headers: { 'content-type': 'application/json' },
      config: fullConfig,
    };

    if (DEBUG_MODE) {
      console.warn(`[MockClient] 404 - No match found for ${method} ${fullUrl}`);
    }

    throw createApiError(
      `Request failed with status code 404`,
      fullConfig,
      404,
      notFoundResponse
    );
  }

  const { endpoint, pathParams } = match;
  const status = getStatusCode(endpoint, method);
  const statusText = getStatusText(status);

  const response: ApiResponse<T> = {
    data: endpoint.response as T,
    status,
    statusText,
    headers: {
      'content-type': 'application/json',
      'x-mock-endpoint': endpoint.endpoint,
      'x-mock-path-params': JSON.stringify(pathParams),
    },
    config: fullConfig,
  };

  if (DEBUG_MODE) {
    console.log(`[MockClient] ${status} ${statusText}`, {
      endpoint: endpoint.endpoint,
      pathParams,
    });
  }

  // Throw error for error responses (like Axios does)
  if (status >= 400) {
    throw createApiError(`Request failed with status code ${status}`, fullConfig, status, response);
  }

  return response;
}

// ============================================================================
// Public API Object
// ============================================================================

/**
 * Axios-like API client that uses mock data
 */
export const api = {
  defaults: {
    baseURL: '',
    headers: {
      common: {
        'Content-Type': 'application/json',
      },
    },
    timeout: 30000,
  },

  /**
   * Generic request method
   */
  async request<T = unknown>(config: ApiRequestConfig): Promise<ApiResponse<T>> {
    const method = (config.method?.toUpperCase() || 'GET') as HttpMethod;
    const url = config.url || '';
    return makeRequest<T>(method, url, {
      ...config,
      baseURL: config.baseURL ?? this.defaults.baseURL,
    });
  },

  /**
   * GET request
   */
  async get<T = unknown>(
    url: string,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, url, method: 'GET' });
  },

  /**
   * POST request
   */
  async post<T = unknown>(
    url: string,
    data?: unknown,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, url, method: 'POST', data });
  },

  /**
   * PUT request
   */
  async put<T = unknown>(
    url: string,
    data?: unknown,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, url, method: 'PUT', data });
  },

  /**
   * PATCH request
   */
  async patch<T = unknown>(
    url: string,
    data?: unknown,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, url, method: 'PATCH', data });
  },

  /**
   * DELETE request
   */
  async delete<T = unknown>(
    url: string,
    config?: ApiRequestConfig
  ): Promise<ApiResponse<T>> {
    return this.request<T>({ ...config, url, method: 'DELETE' });
  },

  /**
   * Interceptors (stub implementation for Axios compatibility)
   */
  interceptors: {
    request: {
      handlers: [] as Array<{
        fulfilled?: (config: ApiRequestConfig) => ApiRequestConfig | Promise<ApiRequestConfig>;
        rejected?: (error: unknown) => unknown;
      }>,
      use(
        onFulfilled?: (config: ApiRequestConfig) => ApiRequestConfig | Promise<ApiRequestConfig>,
        onRejected?: (error: unknown) => unknown
      ): number {
        return this.handlers.push({ fulfilled: onFulfilled, rejected: onRejected }) - 1;
      },
      eject(id: number): void {
        if (this.handlers[id]) {
          this.handlers[id] = {};
        }
      },
    },
    response: {
      handlers: [] as Array<{
        fulfilled?: (response: ApiResponse) => ApiResponse | Promise<ApiResponse>;
        rejected?: (error: unknown) => unknown;
      }>,
      use(
        onFulfilled?: (response: ApiResponse) => ApiResponse | Promise<ApiResponse>,
        onRejected?: (error: unknown) => unknown
      ): number {
        return this.handlers.push({ fulfilled: onFulfilled, rejected: onRejected }) - 1;
      },
      eject(id: number): void {
        if (this.handlers[id]) {
          this.handlers[id] = {};
        }
      },
    },
  },
};

// ============================================================================
// Utility Exports
// ============================================================================

/**
 * Check if an error is an API error
 */
export function isApiError(error: unknown): error is ApiError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'isAxiosError' in error &&
    (error as ApiError).isAxiosError === true
  );
}

/**
 * Get all mock endpoints (for debugging/testing)
 */
export function getMockEndpoints(): MockEndpoint[] {
  return mockParser.getAllEndpoints();
}

/**
 * Type exports
 */
export type { ApiRequestConfig, ApiResponse, ApiError, MockEndpoint };
