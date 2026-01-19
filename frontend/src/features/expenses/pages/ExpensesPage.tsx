import { useState, useEffect, useCallback } from 'react';
import {
  Receipt,
  Banknote,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  Clock,
  FileImage,
  AlertTriangle,
  DollarSign,
  Truck,
  Wrench,
  Package,
  CircleDot,
  User,
  Building2,
  Eye,
  ExternalLink,
  Wallet,
  Plus,
  X,
} from 'lucide-react';
import { format, isPast, formatDistanceToNow } from 'date-fns';
import {
  useExpenses,
  useApproveExpense,
  useRejectExpense,
  useIssueCash,
  useSubmitProof,
  useVerifyProof,
  useRejectProof,
  useCashBalance,
} from '../api/useExpenses';
import { useAuthStore } from '../../../store/authStore';
import { cn } from '../../../lib/utils';
import {
  EXPENSE_STATUS_CONFIG,
  DEFAULT_EXPENSE_STATUS_CONFIG,
  formatUZS,
  getExpenseTypeLabel,
  type Expense,
} from '../../../types/expense';
import { CreateExpenseModal } from '../components/CreateExpenseModal';

type TabType = 'to_approve' | 'to_pay' | 'proof_review';

const TABS: { key: TabType; label: string; icon: React.ComponentType<{ className?: string }>; description: string }[] = [
  { key: 'to_approve', label: 'To Approve', icon: Receipt, description: 'New requests awaiting approval' },
  { key: 'to_pay', label: 'To Pay', icon: Banknote, description: 'Approved requests awaiting cash' },
  { key: 'proof_review', label: 'Proof Review', icon: FileImage, description: 'Receipts awaiting verification' },
];

// Role-based access control
const CASHIER_ROLES = ['cash', 'director', 'founder'];
const CASH_ONLY_ROLES = ['cash'];

// Roles that can request money (everyone except cash and accounting)
const CAN_REQUEST_MONEY_ROLES = ['founder', 'director', 'sales', 'warehouse', 'procurement', 'logistics', 'brigadier'];

// Toast types
type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

// Toast Component
function ToastNotification({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const bgColor = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    info: 'bg-blue-500',
  }[toast.type];

  const Icon = {
    success: CheckCircle2,
    error: XCircle,
    info: AlertCircle,
  }[toast.type];

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg text-white',
        bgColor,
        'animate-in slide-in-from-top-2 fade-in duration-300'
      )}
    >
      <Icon className="h-5 w-5 flex-shrink-0" />
      <p className="text-sm font-medium flex-1">{toast.message}</p>
      <button
        onClick={() => onDismiss(toast.id)}
        className="p-1 hover:bg-white/20 rounded transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

// Toast Container
function ToastContainer({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => (
        <ToastNotification key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

export function ExpensesPage() {
  const [activeTab, setActiveTab] = useState<TabType>('to_approve');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const { data, isLoading, error, refetch } = useExpenses();
  const { data: balanceData } = useCashBalance();
  const role = useAuthStore((state) => state.role);

  // Toast helper functions
  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Permission checks
  const canApproveReject = CASHIER_ROLES.includes(role || '');
  const canIssueCash = CASH_ONLY_ROLES.includes(role || '');
  const canVerifyProof = CASH_ONLY_ROLES.includes(role || '');
  const isCashier = role === 'cash';
  const canRequestMoney = CAN_REQUEST_MONEY_ROLES.includes(role || '');

  const expenses = data?.data || [];
  const cashBalance = balanceData?.data;

  // Mock data for demo
  const mockExpenses: Expense[] = [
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

  const displayExpenses = expenses.length > 0 ? expenses : mockExpenses;

  // Filter expenses by tab
  const getFilteredExpenses = () => {
    switch (activeTab) {
      case 'to_approve':
        return displayExpenses?.filter((e) => e?.status === 'pending') || [];
      case 'to_pay':
        return displayExpenses?.filter((e) => e?.status === 'approved') || [];
      case 'proof_review':
        return displayExpenses?.filter((e) => e?.status === 'proof_submitted') || [];
      default:
        return [];
    }
  };

  const filteredExpenses = getFilteredExpenses();

  // Calculate stats with safety checks
  const pendingCount = displayExpenses?.filter((e) => e?.status === 'pending')?.length || 0;
  const approvedCount = displayExpenses?.filter((e) => e?.status === 'approved')?.length || 0;
  const proofReviewCount = displayExpenses?.filter((e) => e?.status === 'proof_submitted')?.length || 0;
  const cashIssuedAmount = displayExpenses
    ?.filter((e) => e?.status === 'cash_issued')
    ?.reduce((sum, e) => sum + (e?.amount || 0), 0) || 0;

  return (
    <div className="space-y-6">
      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isCashier ? 'Cash Management (Kassa)' : 'Expenses'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {isCashier
              ? 'Approve requests, issue cash, and verify expense proofs'
              : 'Manage expense requests and cash operations'}
          </p>
        </div>

        {/* Request Money Button - Only for employees (not cashier or accounting) */}
        {canRequestMoney && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className={cn(
              'flex items-center gap-2 px-4 py-2.5 rounded-lg',
              'bg-purple-600 hover:bg-purple-700 text-white font-medium',
              'transition-colors shadow-sm'
            )}
          >
            <Plus className="h-5 w-5" />
            Request Money
          </button>
        )}
      </div>

      {/* Cash Balance Card (Cashier Only) */}
      {isCashier && (
        <div className="bg-gradient-to-r from-green-600 to-emerald-700 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-white/20 rounded-lg">
              <Wallet className="h-8 w-8" />
            </div>
            <div>
              <p className="text-green-100 text-sm font-medium">Current Balance</p>
              <p className="text-3xl font-bold">
                {formatUZS(cashBalance?.currentBalance ?? 15000000)}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/20">
            <div>
              <p className="text-green-100 text-xs">Total Income</p>
              <p className="text-lg font-semibold">
                {formatUZS(cashBalance?.totalIncome ?? 50000000)}
              </p>
            </div>
            <div>
              <p className="text-green-100 text-xs">Total Expenses</p>
              <p className="text-lg font-semibold">
                {formatUZS(cashBalance?.totalExpenses ?? 35000000)}
              </p>
            </div>
            <div>
              <p className="text-green-100 text-xs">Pending Payments</p>
              <p className="text-lg font-semibold">
                {formatUZS(cashBalance?.pendingPayments ?? cashIssuedAmount)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Workflow Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="To Approve"
          value={pendingCount}
          icon={Clock}
          color="yellow"
          onClick={() => setActiveTab('to_approve')}
          active={activeTab === 'to_approve'}
        />
        <StatCard
          label="To Pay"
          value={approvedCount}
          icon={Banknote}
          color="purple"
          onClick={() => setActiveTab('to_pay')}
          active={activeTab === 'to_pay'}
        />
        <StatCard
          label="Proof Review"
          value={proofReviewCount}
          icon={FileImage}
          color="teal"
          onClick={() => setActiveTab('proof_review')}
          active={activeTab === 'proof_review'}
        />
      </div>

      {/* Tab Header with Description */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {(() => {
              const currentTab = TABS.find((t) => t.key === activeTab);
              const Icon = currentTab?.icon || Receipt;
              return (
                <>
                  <div className="p-2 rounded-lg bg-blue-50">
                    <Icon className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-gray-900">{currentTab?.label}</h2>
                    <p className="text-sm text-gray-500">{currentTab?.description}</p>
                  </div>
                </>
              );
            })()}
          </div>
          <div className="flex gap-2">
            {TABS.map((tab) => {
              const count =
                tab.key === 'to_approve' ? pendingCount :
                tab.key === 'to_pay' ? approvedCount :
                proofReviewCount;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'px-3 py-1.5 text-sm font-medium rounded-lg transition-colors',
                    activeTab === tab.key
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-500 hover:bg-gray-100'
                  )}
                >
                  {tab.label}
                  {count > 0 && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-xs bg-gray-200 text-gray-700">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <p className="text-red-600">Failed to load expenses</p>
        </div>
      ) : filteredExpenses.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <Receipt className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No expenses in this category</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredExpenses.map((expense) => (
            <ExpenseCard
              key={expense?.id || Math.random()}
              expense={expense}
              activeTab={activeTab}
              canApproveReject={canApproveReject}
              canIssueCash={canIssueCash}
              canVerifyProof={canVerifyProof}
              showToast={showToast}
            />
          ))}
        </div>
      )}

      {/* Create Expense Modal */}
      <CreateExpenseModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          refetch();
          showToast('Request sent to Cashier', 'success');
        }}
      />
    </div>
  );
}

// ============================================================================
// Stat Card Component
// ============================================================================

function StatCard({
  label,
  value,
  icon: Icon,
  color,
  isText = false,
  onClick,
  active = false,
}: {
  label: string;
  value: number | string;
  icon: React.ComponentType<{ className?: string }>;
  color: 'yellow' | 'purple' | 'orange' | 'green' | 'teal';
  isText?: boolean;
  onClick?: () => void;
  active?: boolean;
}) {
  const colorClasses = {
    yellow: 'bg-yellow-50 text-yellow-600',
    purple: 'bg-purple-50 text-purple-600',
    orange: 'bg-orange-50 text-orange-600',
    green: 'bg-green-50 text-green-600',
    teal: 'bg-teal-50 text-teal-600',
  };

  return (
    <div
      className={cn(
        'bg-white rounded-lg shadow p-4 transition-all',
        onClick && 'cursor-pointer hover:shadow-md',
        active && 'ring-2 ring-blue-500 ring-offset-2'
      )}
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <div className={cn('p-2 rounded-lg', colorClasses[color])}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-gray-500 truncate">{label}</p>
          <p className={cn('font-bold truncate', isText ? 'text-lg' : 'text-2xl')}>
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Expense Card Component
// ============================================================================

function ExpenseCard({
  expense,
  activeTab,
  canApproveReject,
  canIssueCash,
  canVerifyProof,
  showToast,
}: {
  expense: Expense;
  activeTab: TabType;
  canApproveReject: boolean;
  canIssueCash: boolean;
  canVerifyProof: boolean;
  showToast: (message: string, type?: ToastType) => void;
}) {
  const approveExpense = useApproveExpense();
  const rejectExpense = useRejectExpense();
  const issueCash = useIssueCash();
  const submitProof = useSubmitProof();
  const verifyProof = useVerifyProof();
  const rejectProof = useRejectProof();

  if (!expense) return null;

  const statusConfig = EXPENSE_STATUS_CONFIG[expense.status] || DEFAULT_EXPENSE_STATUS_CONFIG;

  const handleApprove = () => {
    approveExpense.mutate(expense.id, {
      onSuccess: () => {
        showToast("Expense Approved. Moved to 'To Pay' list.", 'success');
      },
      onError: () => {
        showToast('Failed to approve expense', 'error');
      },
    });
  };

  const handleReject = () => {
    const reason = window.prompt('Enter rejection reason:');
    if (reason) {
      rejectExpense.mutate({ expenseId: expense.id, reason }, {
        onSuccess: () => {
          showToast('Expense Rejected.', 'success');
        },
        onError: () => {
          showToast('Failed to reject expense', 'error');
        },
      });
    }
  };

  const handleIssueCash = () => {
    issueCash.mutate(expense.id, {
      onSuccess: () => {
        showToast('Cash Issued. Employee can now collect the money.', 'success');
      },
      onError: () => {
        showToast('Failed to issue cash', 'error');
      },
    });
  };

  const handleSubmitProof = () => {
    // In a real app, this would open a file upload dialog
    submitProof.mutate({
      expenseId: expense.id,
      proofUrl: '/uploads/receipt.jpg',
      proofType: 'receipt',
    }, {
      onSuccess: () => {
        showToast('Proof submitted successfully', 'success');
      },
      onError: () => {
        showToast('Failed to submit proof', 'error');
      },
    });
  };

  const handleVerifyProof = () => {
    verifyProof.mutate(expense.id, {
      onSuccess: () => {
        showToast('Proof Verified. Expense Closed.', 'success');
      },
      onError: () => {
        showToast('Failed to verify proof', 'error');
      },
    });
  };

  const handleRejectProof = () => {
    const reason = window.prompt('Enter reason for rejecting the proof:');
    if (reason) {
      rejectProof.mutate({ expenseId: expense.id, reason }, {
        onSuccess: () => {
          showToast('Proof Rejected. Employee must re-upload.', 'success');
        },
        onError: () => {
          showToast('Failed to reject proof', 'error');
        },
      });
    }
  };

  const handleViewProof = () => {
    if (expense.proofs && expense.proofs.length > 0) {
      window.open(expense.proofs[0].url, '_blank');
    }
  };

  // Check if proof deadline is past
  const isOverdue = expense.proofDeadline && isPast(new Date(expense.proofDeadline));

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-100">
      {/* Card Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <ExpenseTypeIcon type={expense.expenseType} />
            <div className="min-w-0">
              <h3 className="font-semibold text-gray-900 truncate">
                {expense.description || 'Expense Request'}
              </h3>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {expense.project?.name || 'Unknown Project'}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {expense.requester?.firstName} {expense.requester?.lastName}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ExpenseStatusBadge status={expense.status} />
          </div>
        </div>
      </div>

      {/* Amount and Details */}
      <div className="p-4 bg-gray-50 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 uppercase font-medium">Amount</p>
            <p className="text-xl font-bold text-gray-900">
              {formatUZS(expense.amount || 0)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500 uppercase font-medium">Type</p>
            <p className="text-sm font-medium text-gray-700">
              {getExpenseTypeLabel(expense.expenseType)}
            </p>
          </div>
        </div>
      </div>

      {/* Deadline Warning (for cash_issued) */}
      {expense.status === 'cash_issued' && expense.proofDeadline && (
        <div
          className={cn(
            'px-4 py-2 flex items-center gap-2 text-sm',
            isOverdue ? 'bg-red-50 text-red-700' : 'bg-yellow-50 text-yellow-700'
          )}
        >
          <AlertTriangle className="h-4 w-4" />
          <span>
            Proof deadline: {format(new Date(expense.proofDeadline), 'MMM d, yyyy')}
            {isOverdue ? ' (OVERDUE)' : ` (${formatDistanceToNow(new Date(expense.proofDeadline), { addSuffix: true })})`}
          </span>
        </div>
      )}

      {/* Proof Info (for proof_submitted) */}
      {expense.status === 'proof_submitted' && expense.proofs && expense.proofs.length > 0 && (
        <div className="px-4 py-2 bg-teal-50 border-b border-gray-100">
          <div className="flex items-center gap-2 text-sm text-teal-700">
            <FileImage className="h-4 w-4" />
            <span>
              {expense.proofs.length} proof(s) submitted
              {expense.proofSubmittedAt && (
                <span className="ml-1">
                  on {format(new Date(expense.proofSubmittedAt), 'MMM d, yyyy')}
                </span>
              )}
            </span>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="p-4">
        {/* To Approve Tab - Approve/Reject (Cashier, Director, Founder only) */}
        {activeTab === 'to_approve' && expense.status === 'pending' && (
          canApproveReject ? (
            <div className="flex gap-2">
              <button
                onClick={handleApprove}
                disabled={approveExpense.isPending}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg',
                  'bg-green-500 hover:bg-green-600 text-white font-medium',
                  'transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                {approveExpense.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </>
                )}
              </button>
              <button
                onClick={handleReject}
                disabled={rejectExpense.isPending}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg',
                  'bg-red-500 hover:bg-red-600 text-white font-medium',
                  'transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                {rejectExpense.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <XCircle className="h-4 w-4" />
                    Reject
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 py-2 px-3 bg-gray-100 rounded-lg">
              <Eye className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-600">
                View Only - Cashier action required
              </span>
            </div>
          )
        )}

        {/* To Pay Tab - Issue Cash (Cashier only) */}
        {activeTab === 'to_pay' && expense.status === 'approved' && (
          canIssueCash ? (
            <button
              onClick={handleIssueCash}
              disabled={issueCash.isPending}
              className={cn(
                'w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg',
                'bg-purple-500 hover:bg-purple-600 text-white font-medium',
                'transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
              )}
            >
              {issueCash.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Banknote className="h-4 w-4" />
                  Issue Cash
                </>
              )}
            </button>
          ) : (
            <div className="flex items-center justify-center gap-2 py-2 px-3 bg-gray-100 rounded-lg">
              <Eye className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-600">
                View Only - Cashier action required
              </span>
            </div>
          )
        )}

        {/* Proof Review Tab - View Proof, Verify & Close, Reject Proof (Cashier only) */}
        {activeTab === 'proof_review' && expense.status === 'proof_submitted' && (
          <div className="space-y-3">
            {/* View Proof Button */}
            {expense.proofs && expense.proofs.length > 0 && (
              <button
                onClick={handleViewProof}
                className={cn(
                  'w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg',
                  'border border-blue-500 text-blue-600 hover:bg-blue-50 font-medium',
                  'transition-colors'
                )}
              >
                <ExternalLink className="h-4 w-4" />
                View Proof ({expense.proofs.length} file{expense.proofs.length > 1 ? 's' : ''})
              </button>
            )}

            {/* Action Buttons (Cashier only) */}
            {canVerifyProof ? (
              <div className="flex gap-2">
                <button
                  onClick={handleVerifyProof}
                  disabled={verifyProof.isPending}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg',
                    'bg-green-500 hover:bg-green-600 text-white font-medium',
                    'transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                >
                  {verifyProof.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Verify & Close
                    </>
                  )}
                </button>
                <button
                  onClick={handleRejectProof}
                  disabled={rejectProof.isPending}
                  className={cn(
                    'flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg',
                    'bg-red-500 hover:bg-red-600 text-white font-medium',
                    'transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                >
                  {rejectProof.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" />
                      Reject Proof
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 py-2 px-3 bg-gray-100 rounded-lg">
                <Eye className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium text-gray-600">
                  View Only - Cashier action required
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
        Created: {expense.createdAt ? format(new Date(expense.createdAt), 'MMM d, yyyy HH:mm') : 'N/A'}
        {expense.approvedBy && (
          <span className="ml-2">
            • Approved by {expense.approvedBy.firstName} {expense.approvedBy.lastName}
          </span>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Expense Type Icon Component
// ============================================================================

function ExpenseTypeIcon({ type }: { type: string }) {
  const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
    transport: Truck,
    tools: Wrench,
    materials: Package,
    small_expense: Receipt,
    food: DollarSign,
  };

  const Icon = iconMap[type] || CircleDot;

  const colorMap: Record<string, string> = {
    transport: 'bg-blue-50 text-blue-600',
    tools: 'bg-orange-50 text-orange-600',
    materials: 'bg-purple-50 text-purple-600',
    small_expense: 'bg-green-50 text-green-600',
    food: 'bg-yellow-50 text-yellow-600',
  };

  const colorClass = colorMap[type] || 'bg-gray-50 text-gray-600';

  return (
    <div className={cn('p-2 rounded-lg', colorClass)}>
      <Icon className="h-5 w-5" />
    </div>
  );
}

// ============================================================================
// Expense Status Badge Component
// ============================================================================

function ExpenseStatusBadge({ status }: { status: string }) {
  const config = EXPENSE_STATUS_CONFIG[status] || DEFAULT_EXPENSE_STATUS_CONFIG;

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
