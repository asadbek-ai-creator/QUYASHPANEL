import { useState } from 'react';
import { X, Loader2, DollarSign, AlertCircle } from 'lucide-react';
import { useCreateExpense, type CreateExpenseData } from '../api/useExpenses';
import { cn } from '../../../lib/utils';

// Expense categories
const EXPENSE_CATEGORIES = [
  { value: 'transport', label: 'Transport' },
  { value: 'materials', label: 'Materials' },
  { value: 'food', label: 'Food' },
  { value: 'tools', label: 'Tools' },
  { value: 'other', label: 'Other' },
];

interface CreateExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function CreateExpenseModal({ isOpen, onClose, onSuccess }: CreateExpenseModalProps) {
  const createExpense = useCreateExpense();

  const [formData, setFormData] = useState({
    amount: '',
    category: 'transport',
    description: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.amount || isNaN(Number(formData.amount)) || Number(formData.amount) <= 0) {
      newErrors.amount = 'Please enter a valid amount';
    }

    if (!formData.category) {
      newErrors.category = 'Please select a category';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Please describe what the money is for';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    const data: CreateExpenseData = {
      amount: Number(formData.amount),
      category: formData.category,
      description: formData.description.trim(),
      expenseType: 'small_expense',
    };

    try {
      await createExpense.mutateAsync(data);

      // Reset form
      setFormData({
        amount: '',
        category: 'transport',
        description: '',
      });
      setErrors({});

      // Call success callback
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Failed to create expense:', error);
    }
  };

  const handleClose = () => {
    if (!createExpense.isPending) {
      setFormData({
        amount: '',
        category: 'transport',
        description: '',
      });
      setErrors({});
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-md transform overflow-hidden rounded-xl bg-white shadow-2xl transition-all">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <DollarSign className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Request Money</h2>
                <p className="text-sm text-gray-500">Submit expense request to Cashier</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              disabled={createExpense.isPending}
              className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Amount Field */}
            <div>
              <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1.5">
                Amount (UZS) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  id="amount"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="e.g., 500000"
                  className={cn(
                    'w-full rounded-lg border px-4 py-2.5 text-sm',
                    'focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent',
                    errors.amount
                      ? 'border-red-300 bg-red-50'
                      : 'border-gray-300 bg-white'
                  )}
                />
              </div>
              {errors.amount && (
                <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {errors.amount}
                </p>
              )}
            </div>

            {/* Category Field */}
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1.5">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className={cn(
                  'w-full rounded-lg border px-4 py-2.5 text-sm',
                  'focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent',
                  errors.category
                    ? 'border-red-300 bg-red-50'
                    : 'border-gray-300 bg-white'
                )}
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {errors.category}
                </p>
              )}
            </div>

            {/* Description Field */}
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1.5">
                Message to Cashier <span className="text-red-500">*</span>
              </label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe what the money is needed for..."
                rows={3}
                className={cn(
                  'w-full rounded-lg border px-4 py-2.5 text-sm resize-none',
                  'focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent',
                  errors.description
                    ? 'border-red-300 bg-red-50'
                    : 'border-gray-300 bg-white'
                )}
              />
              {errors.description && (
                <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {errors.description}
                </p>
              )}
            </div>

            {/* Info Box */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-700">
                Your request will be sent to the Cashier for approval. You will be notified when cash is ready for collection.
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={handleClose}
                disabled={createExpense.isPending}
                className={cn(
                  'flex-1 px-4 py-2.5 rounded-lg text-sm font-medium',
                  'border border-gray-300 text-gray-700 bg-white',
                  'hover:bg-gray-50 transition-colors',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createExpense.isPending}
                className={cn(
                  'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium',
                  'bg-purple-600 text-white',
                  'hover:bg-purple-700 transition-colors',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                {createExpense.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  'Submit Request'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
