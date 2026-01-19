import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter, ChevronRight, Loader2 } from 'lucide-react';
import { useProjects } from '../api/useProjects';
import { ProjectStatusBadge } from '../components/ProjectStatusBadge';
import { CreateLeadModal } from '../components/CreateLeadModal';
import { useAuthStore } from '../../../store/authStore';
import { cn } from '../../../lib/utils';
import type { ProjectStatus } from '../../../types/project';

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All Statuses' },
  { value: 'created', label: 'Created' },
  { value: 'in_processing', label: 'In Processing' },
  { value: 'contract_signed', label: 'Contract Signed' },
  { value: 'preparation', label: 'Preparation' },
  { value: 'in_process', label: 'In Process' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'installed', label: 'Installed' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'completed', label: 'Completed' },
  { value: 'blocked', label: 'Blocked' },
];

export function ProjectsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateLeadModalOpen, setIsCreateLeadModalOpen] = useState(false);

  const { data, isLoading, error, refetch } = useProjects(statusFilter || undefined);
  const role = useAuthStore((state) => state.role);

  // Only sales, director, and founder can create new leads
  const canCreateLead = role === 'sales' || role === 'director' || role === 'founder';

  const projects = data?.data?.projects || [];

  // Client-side search filtering
  const filteredProjects = projects.filter((project) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      project.name.toLowerCase().includes(query) ||
      project.projectNumber.toLowerCase().includes(query) ||
      project.client.name.toLowerCase().includes(query)
    );
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('uz-UZ', {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount) + ' UZS';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage and track all solar installation projects
          </p>
        </div>
        {canCreateLead && (
          <button
            onClick={() => setIsCreateLeadModalOpen(true)}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2',
              'bg-blue-600 text-white rounded-lg',
              'hover:bg-blue-700 transition-colors',
              'font-medium text-sm'
            )}
          >
            <Plus className="h-4 w-4" />
            New Lead
          </button>
        )}
      </div>

      {/* Create Lead Modal */}
      <CreateLeadModal
        isOpen={isCreateLeadModalOpen}
        onClose={() => setIsCreateLeadModalOpen(false)}
        onSuccess={() => {
          setIsCreateLeadModalOpen(false);
          refetch();
        }}
      />

      {/* Filters Bar */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search projects, clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={cn(
                'w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg',
                'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                'text-sm placeholder:text-gray-400'
              )}
            />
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
                'text-sm bg-white min-w-[160px]'
              )}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Projects List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-red-600">Failed to load projects</p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No projects found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Project
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contract
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payment
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredProjects.map((project) => (
                  <tr
                    key={project.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900">{project.name}</p>
                        <p className="text-sm text-gray-500">{project.projectNumber}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-gray-900">{project.client.name}</p>
                        <p className="text-sm text-gray-500">{project.client.phone}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <ProjectStatusBadge status={project.currentStatus} size="sm" />
                      {project.waitingReason && (
                        <p className="text-xs text-orange-600 mt-1 max-w-[200px] truncate">
                          {project.waitingReason}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">
                        {formatCurrency(project.contract.amount)}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm text-gray-900">
                          {formatCurrency(project.contract.totalReceived)}
                        </p>
                        <PaymentStatusBadge status={project.contract.paymentStatus} />
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/projects/${project.id}`}
                        className={cn(
                          'inline-flex items-center gap-1 px-3 py-1.5',
                          'text-sm font-medium text-blue-600 hover:text-blue-700',
                          'hover:bg-blue-50 rounded-md transition-colors'
                        )}
                      >
                        View
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer with count */}
        {!isLoading && !error && filteredProjects.length > 0 && (
          <div className="px-6 py-3 bg-gray-50 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              Showing {filteredProjects.length} of {data?.data?.total || 0} projects
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function PaymentStatusBadge({ status }: { status: 'unpaid' | 'partial' | 'paid' }) {
  const config = {
    unpaid: { label: 'Unpaid', className: 'text-red-600 bg-red-50' },
    partial: { label: 'Partial', className: 'text-yellow-600 bg-yellow-50' },
    paid: { label: 'Paid', className: 'text-green-600 bg-green-50' },
  };

  const { label, className } = config[status];

  return (
    <span className={cn('text-xs px-1.5 py-0.5 rounded', className)}>
      {label}
    </span>
  );
}
