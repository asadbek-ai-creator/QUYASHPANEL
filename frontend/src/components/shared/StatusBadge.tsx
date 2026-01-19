import { cn } from '../../lib/utils';

type StatusVariant = 'success' | 'warning' | 'error' | 'info' | 'default';

interface StatusBadgeProps {
  status: string;
  variant?: StatusVariant;
  className?: string;
}

const variantStyles: Record<StatusVariant, string> = {
  success: 'bg-green-100 text-green-800 border-green-200',
  warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  error: 'bg-red-100 text-red-800 border-red-200',
  info: 'bg-blue-100 text-blue-800 border-blue-200',
  default: 'bg-gray-100 text-gray-800 border-gray-200',
};

export function StatusBadge({ status, variant = 'default', className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
        variantStyles[variant],
        className
      )}
    >
      {status}
    </span>
  );
}

// Helper function to get variant based on common status values
export function getStatusVariant(status: string): StatusVariant {
  const lowerStatus = status.toLowerCase();

  if (['completed', 'approved', 'paid', 'delivered', 'closed', 'active'].includes(lowerStatus)) {
    return 'success';
  }
  if (['pending', 'waiting', 'in_progress', 'in_process', 'processing'].includes(lowerStatus)) {
    return 'warning';
  }
  if (['rejected', 'blocked', 'failed', 'overdue', 'cancelled'].includes(lowerStatus)) {
    return 'error';
  }
  if (['created', 'new', 'confirmed', 'scheduled'].includes(lowerStatus)) {
    return 'info';
  }

  return 'default';
}
