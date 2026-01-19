import { useState, useRef } from 'react';
import { X, Loader2, DollarSign, Percent, FileText, Shield, Upload, File, CheckCircle2, Trash2 } from 'lucide-react';
import { api } from '../../../api/mockClient';
import { cn } from '../../../lib/utils';

// Allowed file types for contract upload
const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
const MAX_FILE_SIZE_MB = 10;

interface CreateContractModalProps {
  isOpen: boolean;
  projectId: string;
  projectName: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface ContractFormData {
  amount: string;
  advancePercent: string;
  paymentTerms: string;
  warrantyMonths: string;
}

const initialFormData: ContractFormData = {
  amount: '',
  advancePercent: '30',
  paymentTerms: '30% advance, 70% upon completion',
  warrantyMonths: '24',
};

export function CreateContractModal({
  isOpen,
  projectId,
  projectName,
  onClose,
  onSuccess,
}: CreateContractModalProps) {
  const [formData, setFormData] = useState<ContractFormData>(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setFileError(null);
    setUploadSuccess(false);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    // Validate file type
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      setFileError('Invalid file type. Please upload a PDF or image file (JPG, PNG).');
      setSelectedFile(null);
      return;
    }

    // Validate file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > MAX_FILE_SIZE_MB) {
      setFileError(`File size must be less than ${MAX_FILE_SIZE_MB}MB. Selected file is ${fileSizeMB.toFixed(1)}MB.`);
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);

    // Simulate upload
    setIsUploading(true);
    setTimeout(() => {
      setIsUploading(false);
      setUploadSuccess(true);
    }, 1500);
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setUploadSuccess(false);
    setFileError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    const amount = parseFloat(formData.amount);
    if (!amount || amount <= 0) {
      setError('Please enter a valid contract amount');
      return;
    }

    const advancePercent = parseFloat(formData.advancePercent);
    if (isNaN(advancePercent) || advancePercent < 0 || advancePercent > 100) {
      setError('Advance percent must be between 0 and 100');
      return;
    }

    const warrantyMonths = parseInt(formData.warrantyMonths);
    if (isNaN(warrantyMonths) || warrantyMonths < 0) {
      setError('Please enter valid warranty months');
      return;
    }

    if (!formData.paymentTerms.trim()) {
      setError('Payment terms are required');
      return;
    }

    setIsSubmitting(true);

    try {
      await api.post(`/projects/${projectId}/contract`, {
        amount: amount,
        advancePercent: advancePercent,
        paymentTerms: formData.paymentTerms.trim(),
        warrantyMonths: warrantyMonths,
      });

      // Reset form and close
      setFormData(initialFormData);
      onSuccess();
    } catch (err) {
      setError('Failed to create contract. Please try again.');
      console.error('Create contract error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setFormData(initialFormData);
      setError(null);
      setSelectedFile(null);
      setFileError(null);
      setUploadSuccess(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      onClose();
    }
  };

  // Calculate advance amount preview
  const amount = parseFloat(formData.amount) || 0;
  const advancePercent = parseFloat(formData.advancePercent) || 0;
  const advanceAmount = (amount * advancePercent) / 100;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('uz-UZ').format(value) + ' UZS';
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
        <div className="relative w-full max-w-lg bg-white rounded-lg shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Draft Contract</h2>
              <p className="text-sm text-gray-500">{projectName}</p>
            </div>
            <button
              onClick={handleClose}
              disabled={isSubmitting}
              className="p-1 text-gray-400 hover:text-gray-600 rounded-md transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="px-6 py-4 space-y-4">
              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              {/* Contract Amount */}
              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                  Contract Amount (UZS) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="number"
                    id="amount"
                    name="amount"
                    value={formData.amount}
                    onChange={handleChange}
                    placeholder="e.g., 30000000"
                    required
                    min="0"
                    step="1000"
                    className={cn(
                      'w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg',
                      'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                      'text-sm placeholder:text-gray-400'
                    )}
                  />
                </div>
                {amount > 0 && (
                  <p className="text-xs text-gray-500 mt-1">{formatCurrency(amount)}</p>
                )}
              </div>

              {/* Advance Percent */}
              <div>
                <label htmlFor="advancePercent" className="block text-sm font-medium text-gray-700 mb-1">
                  Advance Payment (%) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Percent className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="number"
                    id="advancePercent"
                    name="advancePercent"
                    value={formData.advancePercent}
                    onChange={handleChange}
                    placeholder="30"
                    required
                    min="0"
                    max="100"
                    className={cn(
                      'w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg',
                      'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                      'text-sm placeholder:text-gray-400'
                    )}
                  />
                </div>
                {advanceAmount > 0 && (
                  <p className="text-xs text-green-600 mt-1">
                    Advance amount: {formatCurrency(advanceAmount)}
                  </p>
                )}
              </div>

              {/* Payment Terms */}
              <div>
                <label htmlFor="paymentTerms" className="block text-sm font-medium text-gray-700 mb-1">
                  Payment Terms <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <FileText className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <textarea
                    id="paymentTerms"
                    name="paymentTerms"
                    value={formData.paymentTerms}
                    onChange={handleChange}
                    placeholder="e.g., 30% advance, 70% upon completion"
                    required
                    rows={2}
                    className={cn(
                      'w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg',
                      'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                      'text-sm placeholder:text-gray-400 resize-none'
                    )}
                  />
                </div>
              </div>

              {/* Warranty Months */}
              <div>
                <label htmlFor="warrantyMonths" className="block text-sm font-medium text-gray-700 mb-1">
                  Warranty Period (months) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Shield className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <select
                    id="warrantyMonths"
                    name="warrantyMonths"
                    value={formData.warrantyMonths}
                    onChange={handleChange}
                    required
                    className={cn(
                      'w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg',
                      'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                      'text-sm bg-white'
                    )}
                  >
                    <option value="12">12 months (1 year)</option>
                    <option value="24">24 months (2 years)</option>
                    <option value="36">36 months (3 years)</option>
                    <option value="60">60 months (5 years)</option>
                  </select>
                </div>
              </div>

              {/* File Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Attach Contract Copy <span className="text-gray-400">(optional)</span>
                </label>

                {!selectedFile ? (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={cn(
                      'border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors',
                      'border-gray-300 hover:border-blue-400 hover:bg-blue-50/50'
                    )}
                  >
                    <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">
                      Click to upload or drag and drop
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      PDF, JPG, PNG (max {MAX_FILE_SIZE_MB}MB)
                    </p>
                  </div>
                ) : (
                  <div className={cn(
                    'border rounded-lg p-3',
                    uploadSuccess ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'
                  )}>
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        'p-2 rounded-lg',
                        uploadSuccess ? 'bg-green-100' : 'bg-gray-200'
                      )}>
                        <File className={cn(
                          'h-5 w-5',
                          uploadSuccess ? 'text-green-600' : 'text-gray-500'
                        )} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {selectedFile.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatFileSize(selectedFile.size)}
                        </p>
                      </div>
                      {isUploading ? (
                        <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />
                      ) : uploadSuccess ? (
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                          <button
                            type="button"
                            onClick={handleRemoveFile}
                            className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                    {uploadSuccess && (
                      <p className="text-xs text-green-600 mt-2">
                        File uploaded successfully (simulated)
                      </p>
                    )}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                {fileError && (
                  <p className="text-xs text-red-600 mt-1">{fileError}</p>
                )}
              </div>

              {/* Summary Preview */}
              {amount > 0 && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Contract Summary</h3>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Total Amount:</span>
                      <span className="font-medium">{formatCurrency(amount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Advance ({advancePercent}%):</span>
                      <span className="font-medium text-green-600">{formatCurrency(advanceAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Remaining:</span>
                      <span className="font-medium">{formatCurrency(amount - advanceAmount)}</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-gray-200 mt-1">
                      <span className="text-gray-500">Warranty:</span>
                      <span className="font-medium">{formData.warrantyMonths} months</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-lg">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className={cn(
                  'px-4 py-2 text-sm font-medium text-gray-700',
                  'border border-gray-300 rounded-lg',
                  'hover:bg-gray-50 transition-colors',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2',
                  'bg-blue-600 text-white text-sm font-medium rounded-lg',
                  'hover:bg-blue-700 transition-colors',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Contract'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
