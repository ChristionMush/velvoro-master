"use client"

import { useEffect } from "react"
import { Input } from "@/components/ui/input"
import { MapPin } from "lucide-react"
import { WizardContextType } from "@/components/order-creation-wizard"
import { FormField } from "@/components/ui/form-feedback"
import { validateStep2 } from "@/lib/hooks/use-wizard-state"

interface Step2LocationsProps {
  wizardContext: WizardContextType
}

export default function Step2Locations({ wizardContext }: Step2LocationsProps) {
  const { state, actions } = wizardContext

  // Handle input changes
  const handleInputChange = (field: keyof typeof state.formData, value: any) => {
    actions.updateFormData({ [field]: value })
    
    // Clear errors for this step when user starts typing
    if (state.stepErrors[2]?.length > 0) {
      actions.clearStepErrors(2)
    }
  }

  // Validate step whenever form data changes
  useEffect(() => {
    const validation = validateStep2(state.formData)
    actions.updateStepValidation(2, validation.isValid)
    
    // Update step errors
    actions.clearStepErrors(2)
    validation.errors.forEach(error => actions.addStepError(2, error))
  }, [state.formData, actions])

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-border">
        <div className="p-2 rounded-lg bg-blue-500/20 border border-blue-500/30">
          <MapPin className="h-5 w-5 text-blue-500" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground">Pickup & Delivery Locations</h3>
          <p className="text-sm text-muted-foreground">
            Specify where the items will be collected and delivered
          </p>
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-6">
        {/* Pickup Location */}
        <FormField
          label="Pickup Location"
          required
          helpText="Full address where items will be collected (minimum 5 characters)"
          error={state.stepErrors[2]?.find(error => error.includes('pickup'))}
        >
          <Input
            id="pickupLocation"
            value={state.formData.pickupLocation || ""}
            onChange={(e) => handleInputChange('pickupLocation', e.target.value)}
            placeholder="e.g., 123 Main Street, Downtown District, City"
            className="h-11"
          />
          <div className="mt-1 text-xs text-muted-foreground">
            Include street number, street name, and area for accurate pickup
          </div>
        </FormField>

        {/* Delivery Location */}
        <FormField
          label="Delivery Location"
          required
          helpText="Full address where items will be delivered (minimum 5 characters)"
          error={state.stepErrors[2]?.find(error => error.includes('delivery'))}
        >
          <Input
            id="deliveryLocation"
            value={state.formData.deliveryLocation || ""}
            onChange={(e) => handleInputChange('deliveryLocation', e.target.value)}
            placeholder="e.g., 456 Oak Avenue, Midtown Area, City"
            className="h-11"
          />
          <div className="mt-1 text-xs text-muted-foreground">
            Include street number, street name, and area for accurate delivery
          </div>
        </FormField>

        {/* Location Tips */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="text-sm font-medium text-blue-800 mb-2">Location Tips</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              Include landmarks or building names when possible
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              Specify floor numbers for multi-story buildings
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-500 mt-0.5">•</span>
              Add any access codes or special instructions in the next steps
            </li>
          </ul>
        </div>

        {/* Validation Summary */}
        {state.stepErrors[2]?.length > 0 && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <h4 className="text-sm font-medium text-red-800 mb-2">Please fix the following issues:</h4>
            <ul className="text-sm text-red-700 space-y-1">
              {state.stepErrors[2].map((error, index) => (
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
            <span className="text-muted-foreground">Step 2 Progress</span>
            <span className={`font-medium ${validateStep2(state.formData).isValid ? 'text-green-600' : 'text-muted-foreground'}`}>
              {validateStep2(state.formData).isValid ? 'Complete' : 'In Progress'}
            </span>
          </div>
          <div className="mt-2 w-full bg-muted rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                validateStep2(state.formData).isValid ? 'bg-green-500 w-full' : 'bg-blue-500 w-1/2'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  )
}