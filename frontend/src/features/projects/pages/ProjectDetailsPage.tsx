import { useState, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Calendar,
  User,
  Loader2,
  FileText,
  Package,
  Truck,
  DollarSign,
  Clock,
  Wrench,
  PenLine,
  CheckCircle,
  AlertCircle,
  ClipboardList,
  Play,
  CheckCircle2,
  AlertTriangle,
  Flag,
} from 'lucide-react';
import { format } from 'date-fns';
import { useProject, useProjectTimeline, useUpdateProjectStatus } from '../api/useProjects';
import { useDeliveries, useConfirmDelivery } from '../../logistics/api/useDeliveries';
import { ProjectStatusBadge } from '../components/ProjectStatusBadge';
import { CreateContractModal } from '../components/CreateContractModal';
import { SiteSetupModal } from '../components/SiteSetupModal';
import { useAuthStore } from '../../../store/authStore';
import { cn } from '../../../lib/utils';
import type { Project } from '../../../types/project';

type TabId = 'overview' | 'materials' | 'deliveries' | 'financials' | 'timeline' | 'installation';

interface Tab {
  id: TabId;
  label: string;
  icon: React.ElementType;
  /** Statuses where this tab should be visible. Empty array = always visible */
  visibleStatuses?: string[];
}

// All available tabs with visibility rules
const ALL_TABS: Tab[] = [
  { id: 'overview', label: 'Overview', icon: FileText },
  { id: 'timeline', label: 'Timeline', icon: Clock },
  { id: 'materials', label: 'Materials', icon: Package, visibleStatuses: ['contract_signed', 'preparation', 'in_process', 'waiting', 'installed', 'delivered', 'completed'] },
  { id: 'deliveries', label: 'Deliveries', icon: Truck, visibleStatuses: ['contract_signed', 'preparation', 'in_process', 'waiting', 'installed', 'delivered', 'completed'] },
  { id: 'financials', label: 'Financials', icon: DollarSign, visibleStatuses: ['contract_signed', 'preparation', 'in_process', 'waiting', 'installed', 'delivered', 'completed'] },
  { id: 'installation', label: 'Installation', icon: Wrench, visibleStatuses: ['in_process', 'waiting', 'installed', 'delivered', 'completed'] },
];

// Tabs that brigadier should NOT see
const BRIGADIER_HIDDEN_TABS: TabId[] = ['financials', 'deliveries'];

/**
 * Get tabs based on project status and user role
 */
function getVisibleTabs(status: string, role: string | null): Tab[] {
  return ALL_TABS.filter((tab) => {
    // Hide specific tabs for brigadier
    if (role === 'brigadier' && BRIGADIER_HIDDEN_TABS.includes(tab.id)) {
      return false;
    }
    // If no visibleStatuses defined, tab is always visible
    if (!tab.visibleStatuses || tab.visibleStatuses.length === 0) {
      return true;
    }
    // Otherwise, check if current status is in the list
    return tab.visibleStatuses.includes(status);
  });
}

export function ProjectDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [isSiteSetupModalOpen, setIsSiteSetupModalOpen] = useState(false);

  const { data, isLoading, error, refetch } = useProject(id || '');
  const project = data?.data;
  const role = useAuthStore((state) => state.role);

  // Mutation for updating project status (used by brigadier to accept project)
  const updateStatusMutation = useUpdateProjectStatus(id || '');

  // Check if user can draft contract (sales role and status is created/in_processing)
  const canDraftContract =
    (role === 'sales' || role === 'founder' || role === 'director') &&
    project &&
    (project.currentStatus === 'created' || project.currentStatus === 'in_processing') &&
    (!project.contract || project.contract.amount === 0);

  // Check if brigadier can accept the project (relaxed for testing: contract_signed OR in_processing)
  const canBrigadierAccept =
    role === 'brigadier' &&
    project &&
    ['contract_signed', 'in_processing'].includes(project.currentStatus);

  // Handler for brigadier accepting the project
  const handleAcceptProject = () => {
    updateStatusMutation.mutate(
      { status: 'preparation', reason: 'Brigadier accepted the project' },
      {
        onSuccess: () => {
          refetch();
        },
      }
    );
  };

  // Check if brigadier can submit site setup (in preparation status)
  const canShowSiteSetup =
    role === 'brigadier' &&
    project &&
    project.currentStatus === 'preparation';

  // Check if brigadier can start installation (in preparation status)
  const canStartInstallation =
    role === 'brigadier' &&
    project &&
    project.currentStatus === 'preparation';

  // Check if brigadier can finish installation (in in_process status)
  const canFinishInstallation =
    role === 'brigadier' &&
    project &&
    project.currentStatus === 'in_process';

  // Handler for starting installation
  const handleStartInstallation = () => {
    updateStatusMutation.mutate(
      { status: 'in_process', reason: 'Brigadier started installation' },
      {
        onSuccess: () => {
          refetch();
        },
      }
    );
  };

  // Handler for finishing installation
  const handleFinishInstallation = () => {
    updateStatusMutation.mutate(
      { status: 'installed', reason: 'Brigadier completed installation' },
      {
        onSuccess: () => {
          refetch();
        },
      }
    );
  };

  // Get visible tabs based on project status and user role
  const visibleTabs = useMemo(() => {
    if (!project) return ALL_TABS;
    return getVisibleTabs(project.currentStatus, role);
  }, [project?.currentStatus, role]);

  // Reset active tab if current tab is no longer visible
  useEffect(() => {
    if (project && !visibleTabs.find((t) => t.id === activeTab)) {
      setActiveTab('overview');
    }
  }, [visibleTabs, activeTab, project]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">Failed to load project details</p>
        <Link to="/projects" className="text-blue-600 hover:underline">
          Back to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link
        to="/projects"
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Projects
      </Link>

      {/* Brigadier Accept Project Banner */}
      {canBrigadierAccept && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-4 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex-shrink-0">
              <AlertCircle className="h-6 w-6 text-amber-600" />
            </div>
            <div className="flex-1">
              <p className="text-amber-800 font-medium">
                You have been assigned this project. Please accept it to start work.
              </p>
            </div>
            <button
              onClick={handleAcceptProject}
              disabled={updateStatusMutation.isPending}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2',
                'bg-blue-600 text-white font-medium rounded-lg',
                'hover:bg-blue-700 transition-colors',
                'disabled:opacity-50 disabled:cursor-not-allowed',
                'whitespace-nowrap'
              )}
            >
              {updateStatusMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Accepting...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4" />
                  Accept Project
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Project Header */}
      <ProjectHeader project={project} canDraftContract={canDraftContract} onDraftContract={() => setIsContractModalOpen(true)} />

      {/* Create Contract Modal */}
      {project && (
        <CreateContractModal
          isOpen={isContractModalOpen}
          projectId={project.id}
          projectName={project.name}
          onClose={() => setIsContractModalOpen(false)}
          onSuccess={() => {
            setIsContractModalOpen(false);
            refetch();
          }}
        />
      )}

      {/* Site Setup Modal (Brigadier) */}
      {project && (
        <SiteSetupModal
          isOpen={isSiteSetupModalOpen}
          projectId={project.id}
          projectName={project.name}
          onClose={() => setIsSiteSetupModalOpen(false)}
          onSuccess={() => {
            setIsSiteSetupModalOpen(false);
            refetch();
          }}
        />
      )}

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px overflow-x-auto">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 whitespace-nowrap',
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'overview' && (
            <OverviewTab
              project={project}
              showSiteSetupButton={canShowSiteSetup}
              onOpenSiteSetup={() => setIsSiteSetupModalOpen(true)}
              showStartInstallation={canStartInstallation}
              onStartInstallation={handleStartInstallation}
              showFinishInstallation={canFinishInstallation}
              onFinishInstallation={handleFinishInstallation}
              isUpdatingStatus={updateStatusMutation.isPending}
            />
          )}
          {activeTab === 'materials' && (
            <MaterialsTab
              project={project}
              projectId={project.id}
              isBrigadier={role === 'brigadier'}
            />
          )}
          {activeTab === 'deliveries' && <DeliveriesTab project={project} />}
          {activeTab === 'financials' && <FinancialsTab project={project} />}
          {activeTab === 'timeline' && <TimelineTab projectId={project.id} />}
          {activeTab === 'installation' && <InstallationTab project={project} />}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Project Header
// ============================================================================

function ProjectHeader({
  project,
  canDraftContract,
  onDraftContract,
}: {
  project: Project;
  canDraftContract?: boolean;
  onDraftContract?: () => void;
}) {
  const hasContract = project.contract && project.contract.amount > 0;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
            <ProjectStatusBadge status={project.currentStatus} size="lg" />
          </div>
          <p className="text-gray-500 mb-4">{project.projectNumber}</p>

          {/* Draft Contract CTA for Sales */}
          {canDraftContract && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-start gap-3">
                <PenLine className="h-5 w-5 text-blue-600 mt-0.5" />
                <div className="flex-1">
                  <h3 className="font-medium text-blue-900">Ready to Draft Contract</h3>
                  <p className="text-sm text-blue-700 mt-1">
                    This lead is ready for contract creation. Add contract details to proceed.
                  </p>
                  <button
                    onClick={onDraftContract}
                    className={cn(
                      'mt-3 inline-flex items-center gap-2 px-4 py-2',
                      'bg-blue-600 text-white text-sm font-medium rounded-lg',
                      'hover:bg-blue-700 transition-colors'
                    )}
                  >
                    <PenLine className="h-4 w-4" />
                    Draft Contract
                  </button>
                </div>
              </div>
            </div>
          )}

          {project.waitingReason && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-orange-800">
                <strong>Waiting:</strong> {project.waitingReason}
              </p>
            </div>
          )}

          {/* Client Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-start gap-3">
              <User className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="font-medium text-gray-900">{project.client.name}</p>
                <p className="text-sm text-gray-500">Client</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-gray-900">{project.client.phone}</p>
                <p className="text-sm text-gray-500">Phone</p>
              </div>
            </div>
            {project.client.email && (
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-gray-900">{project.client.email}</p>
                  <p className="text-sm text-gray-500">Email</p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-gray-900">{project.client.address}</p>
                <p className="text-sm text-gray-500">Address</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4 lg:w-80">
          {hasContract ? (
            <>
              <StatCard
                label="Contract Value"
                value={formatCurrency(project.contract.amount)}
                variant="blue"
              />
              <StatCard
                label="Received"
                value={formatCurrency(project.contract.totalReceived)}
                variant="green"
              />
              <StatCard
                label="Outstanding"
                value={formatCurrency(project.contract.totalDebt || 0)}
                variant="orange"
              />
            </>
          ) : (
            <div className="col-span-2 bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
              <p className="text-sm text-gray-500">No contract drafted yet</p>
            </div>
          )}
          <StatCard
            label="Created"
            value={format(new Date(project.createdAt), 'MMM d, yyyy')}
            variant="gray"
          />
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  variant,
}: {
  label: string;
  value: string;
  variant: 'blue' | 'green' | 'orange' | 'gray';
}) {
  const variantStyles = {
    blue: 'bg-blue-50 border-blue-100',
    green: 'bg-green-50 border-green-100',
    orange: 'bg-orange-50 border-orange-100',
    gray: 'bg-gray-50 border-gray-100',
  };

  return (
    <div className={cn('rounded-lg border p-3', variantStyles[variant])}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="font-semibold text-gray-900 truncate">{value}</p>
    </div>
  );
}

// ============================================================================
// Tab Components
// ============================================================================

function OverviewTab({
  project,
  showSiteSetupButton,
  onOpenSiteSetup,
  showStartInstallation,
  onStartInstallation,
  showFinishInstallation,
  onFinishInstallation,
  isUpdatingStatus,
}: {
  project: Project;
  showSiteSetupButton?: boolean;
  onOpenSiteSetup?: () => void;
  showStartInstallation?: boolean;
  onStartInstallation?: () => void;
  showFinishInstallation?: boolean;
  onFinishInstallation?: () => void;
  isUpdatingStatus?: boolean;
}) {
  const hasContract = project.contract && project.contract.amount > 0;
  const hasSiteSurvey = project.siteSurvey && project.siteSurvey.status;
  const hasBudget = project.projectBudget;
  const isLeadStage = project.currentStatus === 'created' || project.currentStatus === 'in_processing';

  return (
    <div className="space-y-6">
      {/* Brigadier Action: Submit Site Report & Request Materials */}
      {showSiteSetupButton && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <ClipboardList className="h-6 w-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-blue-900 mb-1">
                Ready to Start Site Survey
              </h3>
              <p className="text-sm text-blue-700 mb-3">
                Submit your site inspection report and request the materials needed for this installation.
              </p>
              <button
                onClick={onOpenSiteSetup}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2',
                  'bg-blue-600 text-white font-medium rounded-lg',
                  'hover:bg-blue-700 transition-colors text-sm'
                )}
              >
                <ClipboardList className="h-4 w-4" />
                Submit Site Report & Request Materials
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Brigadier Action: Start Installation */}
      {showStartInstallation && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <Play className="h-6 w-6 text-green-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-green-900 mb-1">
                Ready to Begin Installation
              </h3>
              <p className="text-sm text-green-700 mb-3">
                Materials have been delivered. Click below to start the installation process.
              </p>
              <button
                onClick={onStartInstallation}
                disabled={isUpdatingStatus}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2',
                  'bg-green-600 text-white font-medium rounded-lg',
                  'hover:bg-green-700 transition-colors text-sm',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                {isUpdatingStatus ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Starting...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Start Installation
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Brigadier Action: Finish Installation */}
      {showFinishInstallation && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0">
              <Flag className="h-6 w-6 text-purple-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-purple-900 mb-1">
                Installation In Progress
              </h3>
              <p className="text-sm text-purple-700 mb-3">
                When all work is completed, mark this installation as finished.
              </p>
              <button
                onClick={onFinishInstallation}
                disabled={isUpdatingStatus}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2',
                  'bg-purple-600 text-white font-medium rounded-lg',
                  'hover:bg-purple-700 transition-colors text-sm',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                {isUpdatingStatus ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Finishing...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Finish Installation
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Site Survey - Only show if data exists */}
      {hasSiteSurvey && (
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Site Survey</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Status:</span>
              <span className="font-medium capitalize">{project.siteSurvey!.status}</span>
            </div>
            {project.siteSurvey!.roofType && (
              <div className="flex justify-between">
                <span className="text-gray-500">Roof Type:</span>
                <span className="font-medium">{project.siteSurvey!.roofType}</span>
              </div>
            )}
            {project.siteSurvey!.roofArea && (
              <div className="flex justify-between">
                <span className="text-gray-500">Roof Area:</span>
                <span className="font-medium">{project.siteSurvey!.roofArea} m²</span>
              </div>
            )}
            {project.siteSurvey!.electricalCapacity && (
              <div className="flex justify-between">
                <span className="text-gray-500">Electrical Capacity:</span>
                <span className="font-medium">{project.siteSurvey!.electricalCapacity} kW</span>
              </div>
            )}
            {project.siteSurvey!.brigadier && (
              <div className="flex justify-between">
                <span className="text-gray-500">Brigadier:</span>
                <span className="font-medium">
                  {project.siteSurvey!.brigadier.firstName} {project.siteSurvey!.brigadier.lastName}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Contract Info */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Contract Details</h3>
        {project.contract && project.contract.amount > 0 ? (
          <div className="space-y-2 text-sm">
            {project.contract.contractNumber && (
              <div className="flex justify-between">
                <span className="text-gray-500">Contract #:</span>
                <span className="font-medium">{project.contract.contractNumber}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-500">Total Amount:</span>
              <span className="font-medium">{formatCurrency(project.contract.amount)}</span>
            </div>
            {project.contract.advancePercent && (
              <div className="flex justify-between">
                <span className="text-gray-500">Advance:</span>
                <span className="font-medium">
                  {project.contract.advancePercent}% ({formatCurrency(project.contract.advanceAmount || 0)})
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-gray-500">Payment Status:</span>
              <span className="font-medium capitalize">{project.contract.paymentStatus}</span>
            </div>
            {project.contract.signedAt && (
              <div className="flex justify-between">
                <span className="text-gray-500">Signed:</span>
                <span className="font-medium">
                  {format(new Date(project.contract.signedAt), 'MMM d, yyyy')}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-4">
            <p className="text-gray-500 text-sm">No contract drafted yet</p>
            <p className="text-xs text-gray-400 mt-1">
              Contract can be created by sales team
            </p>
          </div>
        )}
      </div>

      {/* Created By */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Created By</h3>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
            <User className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">
              {project.createdBy.firstName} {project.createdBy.lastName}
            </p>
            <p className="text-sm text-gray-500">
              {format(new Date(project.createdAt), 'MMM d, yyyy h:mm a')}
            </p>
          </div>
        </div>
      </div>

      {/* Budget Summary */}
      {project.projectBudget && (
        <div className="bg-gray-50 rounded-lg p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Budget Summary</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Materials:</span>
              <span className="font-medium">{formatCurrency(project.projectBudget.materialsCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Labor:</span>
              <span className="font-medium">{formatCurrency(project.projectBudget.laborCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Transport:</span>
              <span className="font-medium">{formatCurrency(project.projectBudget.transportCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Other:</span>
              <span className="font-medium">{formatCurrency(project.projectBudget.otherCost)}</span>
            </div>
            <div className="border-t pt-2 flex justify-between font-semibold">
              <span>Total Estimated:</span>
              <span>{formatCurrency(project.projectBudget.estimatedCost)}</span>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

function MaterialsTab({
  project,
  projectId,
  isBrigadier,
}: {
  project: Project;
  projectId?: string;
  isBrigadier?: boolean;
}) {
  const materials = project.materialRequirements || [];

  // Fetch deliveries for this project (brigadier only)
  const { data: deliveriesData, refetch: refetchDeliveries } = useDeliveries();
  const confirmDeliveryMutation = useConfirmDelivery();

  // Filter deliveries for this project with status 'gave' (handed over by logistics)
  const pendingConfirmations = useMemo(() => {
    if (!isBrigadier || !projectId || !deliveriesData?.data) return [];
    return deliveriesData.data.filter(
      (d) => d.projectId === projectId && d.status === 'gave'
    );
  }, [isBrigadier, projectId, deliveriesData]);

  const handleConfirmDelivery = (deliveryId: string) => {
    confirmDeliveryMutation.mutate(deliveryId, {
      onSuccess: () => {
        refetchDeliveries();
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Pending Delivery Confirmations (Brigadier only) */}
      {isBrigadier && pendingConfirmations.length > 0 && (
        <div className="space-y-3">
          {pendingConfirmations.map((delivery) => (
            <div
              key={delivery.id}
              className="bg-amber-50 border border-amber-300 rounded-lg p-4"
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <AlertTriangle className="h-6 w-6 text-amber-600" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-amber-900 mb-1">
                    Shipment Arrived - Please Confirm
                  </h4>
                  <p className="text-sm text-amber-700 mb-2">
                    Delivery #{delivery.id.slice(-6)} has been handed over by the driver.
                  </p>
                  <div className="bg-amber-100/50 rounded p-2 mb-3">
                    <p className="text-xs font-medium text-amber-800 mb-1">Items:</p>
                    <ul className="text-sm text-amber-700">
                      {delivery.items.map((item) => (
                        <li key={item.id}>
                          • {item.category.replace(/_/g, ' ')} × {item.quantity}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    onClick={() => handleConfirmDelivery(delivery.id)}
                    disabled={confirmDeliveryMutation.isPending}
                    className={cn(
                      'inline-flex items-center gap-2 px-4 py-2',
                      'bg-amber-600 text-white font-medium rounded-lg',
                      'hover:bg-amber-700 transition-colors text-sm',
                      'disabled:opacity-50 disabled:cursor-not-allowed'
                    )}
                  >
                    {confirmDeliveryMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Confirming...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm Receipt
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Materials Table */}
      {materials.length === 0 ? (
        <EmptyState message="No material requirements yet" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Priority</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {materials.map((material) => (
                <tr key={material.id}>
                  <td className="px-4 py-3 font-medium text-gray-900 capitalize">
                    {material.category.replace(/_/g, ' ')}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{material.quantity}</td>
                  <td className="px-4 py-3">
                    <PriorityBadge priority={material.priority} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={material.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function DeliveriesTab({ project }: { project: Project }) {
  const deliveries = project.deliveryRequests || [];

  if (deliveries.length === 0) {
    return <EmptyState message="No delivery requests yet" />;
  }

  return (
    <div className="space-y-4">
      {deliveries.map((delivery) => (
        <div key={delivery.id} className="border rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="font-medium text-gray-900">Delivery #{delivery.id}</span>
            <StatusBadge status={delivery.status} />
          </div>
          <div className="text-sm text-gray-500 mb-2">
            Created: {format(new Date(delivery.createdAt), 'MMM d, yyyy')}
          </div>
          <div className="bg-gray-50 rounded p-3">
            <p className="text-sm font-medium text-gray-700 mb-2">Items:</p>
            <ul className="space-y-1">
              {delivery.items.map((item) => (
                <li key={item.id} className="text-sm text-gray-600">
                  • {item.category.replace(/_/g, ' ')} × {item.quantity}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}

function FinancialsTab({ project }: { project: Project }) {
  const payments = project.contract.payments || [];
  const expenses = project.expenseRequests || [];
  const financial = project.financialSummary;

  return (
    <div className="space-y-6">
      {/* Financial Summary */}
      {financial && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 rounded-lg p-4">
            <p className="text-sm text-blue-600 mb-1">Total Revenue</p>
            <p className="text-xl font-bold text-blue-900">{formatCurrency(financial.totalRevenue)}</p>
          </div>
          <div className="bg-red-50 rounded-lg p-4">
            <p className="text-sm text-red-600 mb-1">Total Expenses</p>
            <p className="text-xl font-bold text-red-900">{formatCurrency(financial.totalExpenses)}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-sm text-green-600 mb-1">Profit</p>
            <p className="text-xl font-bold text-green-900">{formatCurrency(financial.profit)}</p>
          </div>
          <div className="bg-purple-50 rounded-lg p-4">
            <p className="text-sm text-purple-600 mb-1">Profit Margin</p>
            <p className="text-xl font-bold text-purple-900">{financial.profitMargin}%</p>
          </div>
        </div>
      )}

      {/* Payments */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-3">Payments Received</h3>
        {payments.length === 0 ? (
          <p className="text-gray-500 text-sm">No payments recorded</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Method</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td className="px-4 py-3 text-gray-900">
                      {format(new Date(payment.paymentDate), 'MMM d, yyyy')}
                    </td>
                    <td className="px-4 py-3 font-medium text-green-600">
                      {formatCurrency(payment.amount)}
                    </td>
                    <td className="px-4 py-3 text-gray-700 capitalize">
                      {payment.paymentMethod.replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-3 text-gray-500">{payment.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Expenses */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-3">Expense Requests</h3>
        {expenses.length === 0 ? (
          <p className="text-gray-500 text-sm">No expense requests</p>
        ) : (
          <div className="space-y-2">
            {expenses.map((expense) => (
              <div key={expense.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{expense.description}</p>
                  <p className="text-sm text-gray-500">
                    {format(new Date(expense.createdAt), 'MMM d, yyyy')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900">{formatCurrency(expense.amount)}</p>
                  <StatusBadge status={expense.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function TimelineTab({ projectId }: { projectId: string }) {
  const { data, isLoading } = useProjectTimeline(projectId);
  const events = data?.data || [];

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </div>
    );
  }

  if (events.length === 0) {
    return <EmptyState message="No timeline events" />;
  }

  return (
    <div className="relative">
      <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200" />
      <div className="space-y-6">
        {events.map((event, index) => (
          <div key={event.id} className="relative pl-10">
            <div className="absolute left-2 w-4 h-4 rounded-full bg-blue-600 border-2 border-white" />
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <ProjectStatusBadge status={event.status} size="sm" />
                <span className="text-sm text-gray-500">
                  {format(new Date(event.timestamp), 'MMM d, yyyy h:mm a')}
                </span>
              </div>
              <p className="text-sm text-gray-700">
                Changed by <span className="font-medium">{event.changedBy.name}</span>
                <span className="text-gray-500"> ({event.changedBy.role})</span>
              </p>
              {event.reason && (
                <p className="text-sm text-orange-600 mt-1">Reason: {event.reason}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function InstallationTab({ project }: { project: Project }) {
  const reports = project.installationReports || [];

  if (reports.length === 0) {
    return <EmptyState message="No installation reports yet" />;
  }

  return (
    <div className="space-y-4">
      {reports.map((report) => (
        <div key={report.id} className="border rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="font-medium text-gray-900">
              {format(new Date(report.reportDate), 'MMMM d, yyyy')}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Progress:</span>
              <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500 rounded-full"
                  style={{ width: `${report.progressPercent}%` }}
                />
              </div>
              <span className="text-sm font-medium">{report.progressPercent}%</span>
            </div>
          </div>
          <p className="text-gray-700 mb-3">{report.workPerformed}</p>
          {report.materialsUsed.length > 0 && (
            <div className="bg-gray-50 rounded p-3">
              <p className="text-sm font-medium text-gray-700 mb-2">Materials Used:</p>
              <ul className="space-y-1">
                {report.materialsUsed.map((item, idx) => (
                  <li key={idx} className="text-sm text-gray-600">
                    • {item.category.replace(/_/g, ' ')} × {item.quantity}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-8">
      <p className="text-gray-500">{message}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const getColor = (s: string) => {
    switch (s.toLowerCase()) {
      case 'approved':
      case 'delivered':
      case 'closed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'in_transit':
      case 'ordered':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <span className={cn('text-xs px-2 py-0.5 rounded-full capitalize', getColor(status))}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: 'low' | 'medium' | 'high' }) {
  const colors = {
    low: 'bg-gray-100 text-gray-800',
    medium: 'bg-yellow-100 text-yellow-800',
    high: 'bg-red-100 text-red-800',
  };

  return (
    <span className={cn('text-xs px-2 py-0.5 rounded-full capitalize', colors[priority])}>
      {priority}
    </span>
  );
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('uz-UZ', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount) + ' UZS';
}
