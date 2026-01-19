import { cn } from '../../../lib/utils';
import type { ProjectStatus } from '../../../types/project';

interface ProjectStatusBadgeProps {
  status: ProjectStatus;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const statusConfig: Record<ProjectStatus, { label: string; color: string }> = {
  created: { label: 'Created', color: 'bg-gray-100 text-gray-800 border-gray-200' },
  in_processing: { label: 'In Processing', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  contract_signed: { label: 'Contract Signed', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
  preparation: { label: 'Preparation', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  in_process: { label: 'In Process', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  waiting: { label: 'Waiting', color: 'bg-orange-100 text-orange-800 border-orange-200' },
  installed: { label: 'Installed', color: 'bg-teal-100 text-teal-800 border-teal-200' },
  delivered: { label: 'Delivered', color: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
  completed: { label: 'Completed', color: 'bg-green-100 text-green-800 border-green-200' },
  blocked: { label: 'Blocked', color: 'bg-red-100 text-red-800 border-red-200' },
};

const sizeClasses = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-sm',
  lg: 'px-3 py-1.5 text-base',
};

export function ProjectStatusBadge({ status, size = 'md', className }: ProjectStatusBadgeProps) {
  const config = statusConfig[status] || { label: status, color: 'bg-gray-100 text-gray-800' };

  return (
    <span
      className={cn(
        'inline-flex items-center font-medium rounded-full border',
        config.color,
        sizeClasses[size],
        className
      )}
    >
      {config.label}
    </span>
  );
}

export function getStatusLabel(status: ProjectStatus): string {
  return statusConfig[status]?.label || status;
}
