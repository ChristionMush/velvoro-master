"use client"

import { useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Package } from "lucide-react"
import { WizardContextType } from "@/components/order-creation-wizard"
import { FormField, CharacterCount } from "@/components/ui/form-feedback"
import { validateStep1 } from "@/lib/hooks/use-wizard-state"

interface Step1OrderDetailsProps {
  wizardContext: WizardContextType
}

export default function Step1OrderDetails({ wizardContext }: Step1OrderDetailsProps) {
  const { state, actions } = wizardContext

  // Handle input changes
  const handleInputChange = (field: keyof typeof state.formData, value: any) => {
    actions.updateFormData({ [field]: value })
    
    // Clear errors for this step when user starts typing
    if (state.stepErrors[1]?.length > 0) {
      actions.clearStepErrors(1)
    }
  }

  // Validate step whenever form data changes
  useEffect(() => {
    const validation = validateStep1(state.formData)
    actions.updateStepValidation(1, validation.isValid)
    
    // Update step errors
    actions.clearStepErrors(1)
    validation.errors.forEach(error => actions.addStepError(1, error))
  }, [state.formData, actions])

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-border">
        <div className="p-2 rounded-lg bg-primary/20 border border-primary/30">
          <Package className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground">Order Details</h3>
          <p className="text-sm text-muted-foreground">
            Provide basic information about the order and items to be delivered
          </p>
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Order Title */}
          <FormField
            label="Order Title"
            required
            helpText="Brief description of the order"
            error={state.stepErrors[1]?.find(error => error.includes('title'))}
          >
            <Input
              id="title"
              value={state.formData.title || ""}
              onChange={(e) => handleInputChange('title', e.target.value)}
              placeholder="e.g., Electronics delivery"
              className="h-11"
            />
          </FormField>

          {/* Parcel Count */}
          <FormField
            label="Parcel Count"
            required
            helpText="Number of packages (1-50)"
            error={state.stepErrors[1]?.find(error => error.includes('parcel'))}
          >
            <Input
              id="parcelCount"
              type="number"
              min="1"
              max="50"
              value={state.formData.parcelCount || 1}
              onChange={(e) => handleInputChange('parcelCount', parseInt(e.target.value) || 1)}
              className="h-11"
            />
          </FormField>
        </div>

        {/* Order Description */}
        <FormField
          label="Order Description"
          required
          helpText="Detailed description of items to be delivered"
          error={state.stepErrors[1]?.find(error => error.includes('description'))}
        >
          <textarea
            id="description"
            value={state.formData.description || ""}
            onChange={(e) => handleInputChange('description', e.target.value)}
            placeholder="Describe the items to be delivered in detail..."
            rows={4}
            maxLength={500}
            className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-none"
          />
          <CharacterCount 
            current={(state.formData.description || "").length} 
            max={500}
            showOnlyWhenNearLimit
          />
        </FormField>

        {/* Validation Summary */}
        {state.stepErrors[1]?.length > 0 && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <h4 className="text-sm font-medium text-red-800 mb-2">Please fix the following issues:</h4>
            <ul className="text-sm text-red-700 space-y-1">
              {state.stepErrors[1].map((error, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-red-500 mt-0.5">•</span>
                  {error}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Progress Indicator */}
        <div className="bg-muted/50 rounded-lg p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Step 1 Progress</span>
            <span className={`font-medium ${validateStep1(state.formData).isValid ? 'text-green-600' : 'text-muted-foreground'}`}>
              {validateStep1(state.formData).isValid ? 'Complete' : 'In Progress'}
            </span>
          </div>
          <div className="mt-2 w-full bg-muted rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                validateStep1(state.formData).isValid ? 'bg-green-500 w-full' : 'bg-primary w-2/3'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  )
}