import { useState } from 'react';
import { X, Loader2, Sun, Home, Zap, Package, Plus, Trash2 } from 'lucide-react';
import { cn } from '../../../lib/utils';

// Material categories for the dropdown
const MATERIAL_CATEGORIES = [
  { value: 'solar_panels', label: 'Solar Panels' },
  { value: 'inverters', label: 'Inverters' },
  { value: 'cables', label: 'Cables' },
  { value: 'mounting', label: 'Mounting Structure' },
  { value: 'batteries', label: 'Batteries' },
  { value: 'connectors', label: 'Connectors' },
  { value: 'other', label: 'Other' },
];

// Electrical connection types
const ELECTRICAL_TYPES = [
  { value: 'single_phase', label: 'Single Phase (220V)' },
  { value: 'three_phase', label: 'Three Phase (380V)' },
];

interface MaterialItem {
  id: string;
  category: string;
  quantity: number;
}

interface SiteSetupModalProps {
  isOpen: boolean;
  projectId: string;
  projectName: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormData {
  sunVisibility: string;
  roofCondition: string;
  electricalConnection: string;
}

const initialFormData: FormData = {
  sunVisibility: '',
  roofCondition: '',
  electricalConnection: 'single_phase',
};

export function SiteSetupModal({
  isOpen,
  projectId,
  projectName,
  onClose,
  onSuccess,
}: SiteSetupModalProps) {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [materials, setMaterials] = useState<MaterialItem[]>([
    { id: '1', category: 'solar_panels', quantity: 10 },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const addMaterialRow = () => {
    const newId = Date.now().toString();
    setMaterials((prev) => [...prev, { id: newId, category: 'solar_panels', quantity: 1 }]);
  };

  const removeMaterialRow = (id: string) => {
    setMaterials((prev) => prev.filter((m) => m.id !== id));
  };

  const updateMaterial = (id: string, field: 'category' | 'quantity', value: string | number) => {
    setMaterials((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.sunVisibility.trim()) {
      setError('Please describe sun visibility and obstacles');
      return;
    }

    if (!formData.roofCondition.trim()) {
      setError('Please describe the roof condition');
      return;
    }

    if (materials.length === 0) {
      setError('Please add at least one material item');
      return;
    }

    // Check for valid quantities
    const invalidMaterial = materials.find((m) => m.quantity <= 0);
    if (invalidMaterial) {
      setError('All material quantities must be greater than 0');
      return;
    }

    setIsSubmitting(true);

    try {
      // Simulate API call - in real app, this would POST to the backend
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Log what would be submitted
      console.log('[SiteSetupModal] Submitting:', {
        projectId,
        siteConditions: {
          sunVisibility: formData.sunVisibility,
          roofCondition: formData.roofCondition,
          electricalConnection: formData.electricalConnection,
        },
        materialRequests: materials,
      });

      // Reset form and close
      setFormData(initialFormData);
      setMaterials([{ id: '1', category: 'solar_panels', quantity: 10 }]);
      onSuccess();
    } catch (err) {
      setError('Failed to submit. Please try again.');
      console.error('Site setup error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setFormData(initialFormData);
      setMaterials([{ id: '1', category: 'solar_panels', quantity: 10 }]);
      setError(null);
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
        <div className="relative w-full max-w-2xl bg-white rounded-lg shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Site Report & Material Request
              </h2>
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
            <div className="px-6 py-4 space-y-6 max-h-[calc(100vh-16rem)] overflow-y-auto">
              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              {/* Section 1: Site Conditions */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Home className="h-4 w-4 text-blue-600" />
                  Site Conditions
                </h3>

                <div className="space-y-4">
                  {/* Sun Visibility */}
                  <div>
                    <label
                      htmlFor="sunVisibility"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      <span className="flex items-center gap-1">
                        <Sun className="h-4 w-4 text-amber-500" />
                        Sun Visibility / Obstacles <span className="text-red-500">*</span>
                      </span>
                    </label>
                    <textarea
                      id="sunVisibility"
                      name="sunVisibility"
                      value={formData.sunVisibility}
                      onChange={handleChange}
                      placeholder="Describe sun exposure, any trees, shadows, or obstacles that may affect panel placement..."
                      required
                      rows={3}
                      className={cn(
                        'w-full px-3 py-2 border border-gray-300 rounded-lg',
                        'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                        'text-sm placeholder:text-gray-400 resize-none'
                      )}
                    />
                  </div>

                  {/* Roof Condition */}
                  <div>
                    <label
                      htmlFor="roofCondition"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      <span className="flex items-center gap-1">
                        <Home className="h-4 w-4 text-gray-500" />
                        Roof Condition / Notes <span className="text-red-500">*</span>
                      </span>
                    </label>
                    <textarea
                      id="roofCondition"
                      name="roofCondition"
                      value={formData.roofCondition}
                      onChange={handleChange}
                      placeholder="Describe roof type, condition, area, structural integrity, and any concerns..."
                      required
                      rows={3}
                      className={cn(
                        'w-full px-3 py-2 border border-gray-300 rounded-lg',
                        'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                        'text-sm placeholder:text-gray-400 resize-none'
                      )}
                    />
                  </div>

                  {/* Electrical Connection */}
                  <div>
                    <label
                      htmlFor="electricalConnection"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      <span className="flex items-center gap-1">
                        <Zap className="h-4 w-4 text-yellow-500" />
                        Electrical Connection <span className="text-red-500">*</span>
                      </span>
                    </label>
                    <select
                      id="electricalConnection"
                      name="electricalConnection"
                      value={formData.electricalConnection}
                      onChange={handleChange}
                      required
                      className={cn(
                        'w-full px-3 py-2 border border-gray-300 rounded-lg',
                        'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                        'text-sm bg-white'
                      )}
                    >
                      {ELECTRICAL_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-gray-200" />

              {/* Section 2: Material Request */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <Package className="h-4 w-4 text-green-600" />
                  Material Request
                </h3>

                <div className="space-y-3">
                  {/* Material Rows */}
                  {materials.map((material, index) => (
                    <div key={material.id} className="flex items-center gap-3">
                      <div className="flex-1">
                        <select
                          value={material.category}
                          onChange={(e) =>
                            updateMaterial(material.id, 'category', e.target.value)
                          }
                          className={cn(
                            'w-full px-3 py-2 border border-gray-300 rounded-lg',
                            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                            'text-sm bg-white'
                          )}
                        >
                          {MATERIAL_CATEGORIES.map((cat) => (
                            <option key={cat.value} value={cat.value}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-24">
                        <input
                          type="number"
                          value={material.quantity}
                          onChange={(e) =>
                            updateMaterial(
                              material.id,
                              'quantity',
                              parseInt(e.target.value) || 0
                            )
                          }
                          min="1"
                          placeholder="Qty"
                          className={cn(
                            'w-full px-3 py-2 border border-gray-300 rounded-lg',
                            'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500',
                            'text-sm text-center'
                          )}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeMaterialRow(material.id)}
                        disabled={materials.length === 1}
                        className={cn(
                          'p-2 rounded-lg transition-colors',
                          materials.length === 1
                            ? 'text-gray-300 cursor-not-allowed'
                            : 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                        )}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}

                  {/* Add Row Button */}
                  <button
                    type="button"
                    onClick={addMaterialRow}
                    className={cn(
                      'w-full py-2 border-2 border-dashed border-gray-300 rounded-lg',
                      'text-sm text-gray-500 font-medium',
                      'hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/50',
                      'transition-colors flex items-center justify-center gap-2'
                    )}
                  >
                    <Plus className="h-4 w-4" />
                    Add Material
                  </button>
                </div>

                {/* Summary */}
                {materials.length > 0 && (
                  <div className="mt-4 bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500 font-medium mb-2">
                      Request Summary:
                    </p>
                    <ul className="text-sm text-gray-700 space-y-1">
                      {materials.map((m) => {
                        const catLabel =
                          MATERIAL_CATEGORIES.find((c) => c.value === m.category)?.label ||
                          m.category;
                        return (
                          <li key={m.id}>
                            • {catLabel}: <span className="font-medium">{m.quantity}</span> units
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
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
                    Submitting...
                  </>
                ) : (
                  'Submit Report & Request'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
