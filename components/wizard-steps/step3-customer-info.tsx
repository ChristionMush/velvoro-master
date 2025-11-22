"use client"

import { useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { User, X } from "lucide-react"
import { WizardContextType } from "@/components/order-creation-wizard"
import { FormField, CharacterCount } from "@/components/ui/form-feedback"
import { validateStep3 } from "@/lib/hooks/use-wizard-state"
import { getValidAlerts } from "@/lib/validation/order-validation"

interface Step3CustomerInfoProps {
  wizardContext: WizardContextType
}

export default function Step3CustomerInfo({ wizardContext }: Step3CustomerInfoProps) {
  const { state, actions } = wizardContext

  // Get available alerts
  const availableAlerts = getValidAlerts() || []

  // Handle input changes
  const handleInputChange = (field: keyof typeof state.formData, value: any) => {
    actions.updateFormData({ [field]: value })
    
    // Clear errors for this step when user starts typing
    if (state.stepErrors[3]?.length > 0) {
      actions.clearStepErrors(3)
    }
  }

  // Handle alert toggle
  const handleAlertToggle = (alert: string, checked: boolean) => {
    const currentAlerts = state.formData.alerts || []
    const newAlerts = checked 
      ? [...currentAlerts, alert]
      : currentAlerts.filter(a => a !== alert)
    
    handleInputChange('alerts', newAlerts)
  }

  // Validate step whenever form data changes
  useEffect(() => {
    const validation = validateStep3(state.formData)
    actions.updateStepValidation(3, validation.isValid)
    
    // Update step errors
    actions.clearStepErrors(3)
    validation.errors.forEach(error => actions.addStepError(3, error))
  }, [state.formData, actions])

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-border">
        <div className="p-2 rounded-lg bg-green-500/20 border border-green-500/30">
          <User className="h-5 w-5 text-green-500" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground">Customer Information</h3>
          <p className="text-sm text-muted-foreground">
            Provide customer details and delivery preferences
          </p>
        </div>
      </div>

      {/* Form Fields */}
      <div className="space-y-6">
        {/* Customer Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Customer Name */}
          <FormField
            label="Customer Name"
            required
            helpText="Full name of the customer (minimum 2 characters)"
            error={state.stepErrors[3]?.find(error => error.includes('name'))}
          >
            <Input
              id="customerName"
              value={state.formData.customerName || ""}
              onChange={(e) => handleInputChange('customerName', e.target.value)}
              placeholder="e.g., John Smith"
              className="h-11"
            />
          </FormField>

          {/* Customer Phone */}
          <FormField
            label="Customer Phone"
            required
            helpText="Contact number for delivery coordination"
            error={state.stepErrors[3]?.find(error => error.includes('phone'))}
          >
            <Input
              id="customerPhone"
              type="tel"
              value={state.formData.customerPhone || ""}
              onChange={(e) => handleInputChange('customerPhone', e.target.value)}
              placeholder="e.g., +1234567890"
              className="h-11"
            />
          </FormField>
        </div>

        {/* Customer Delivery Code */}
        <FormField
          label="Customer Delivery Code (Optional)"
          helpText="4-10 alphanumeric characters for secure delivery"
          error={state.stepErrors[3]?.find(error => error.includes('code'))}
        >
          <Input
            id="customerDeliveryCode"
            value={state.formData.customerDeliveryCode || ""}
            onChange={(e) => handleInputChange('customerDeliveryCode', e.target.value)}
            placeholder="e.g., ABC123"
            maxLength={10}
            className="h-11"
          />
        </FormField>

        {/* Delivery Options */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium text-foreground">Delivery Options</h4>
          
          {/* QR Code Visibility */}
          <div className="flex items-center space-x-3">
            <Checkbox
              id="qrCodeVisible"
              checked={state.formData.qrCodeVisible || false}
              onCheckedChange={(checked) => handleInputChange('qrCodeVisible', checked)}
            />
            <Label htmlFor="qrCodeVisible" className="text-sm">
              QR Code Visible to Customer
            </Label>
          </div>

          {/* Delivery Alerts */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Delivery Alerts</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {availableAlerts.map((alert) => (
                <div key={alert} className="flex items-center space-x-2">
                  <Checkbox
                    id={`alert-${alert}`}
                    checked={(state.formData.alerts || []).includes(alert)}
                    onCheckedChange={(checked) => handleAlertToggle(alert, checked as boolean)}
                  />
                  <Label htmlFor={`alert-${alert}`} className="text-sm">
                    {alert.replace('_', ' ')}
                  </Label>
                </div>
              ))}
            </div>
            
            {/* Selected Alerts Display */}
            {(state.formData.alerts || []).length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {(state.formData.alerts || []).map((alert) => (
                  <Badge key={alert} variant="secondary" className="text-xs">
                    {alert.replace('_', ' ')}
                    <button
                      type="button"
                      onClick={() => handleAlertToggle(alert, false)}
                      className="ml-1 hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Special Notes */}
        <FormField
          label="Special Notes (Optional)"
          helpText="Any special instructions or notes for the delivery"
          error={state.stepErrors[3]?.find(error => error.includes('notes'))}
        >
          <textarea
            id="specialNotes"
            value={state.formData.specialNotes || ""}
            onChange={(e) => handleInputChange('specialNotes', e.target.value)}
            placeholder="Any special instructions, access codes, or delivery notes..."
            rows={3}
            maxLength={500}
            className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-none"
          />
          <CharacterCount 
            current={(state.formData.specialNotes || "").length} 
            max={500}
            showOnlyWhenNearLimit
          />
        </FormField>

        {/* Validation Summary */}
        {state.stepErrors[3]?.length > 0 && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <h4 className="text-sm font-medium text-red-800 mb-2">Please fix the following issues:</h4>
            <ul className="text-sm text-red-700 space-y-1">
              {state.stepErrors[3].map((error, index) => (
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
            <span className="text-muted-foreground">Step 3 Progress</span>
            <span className={`font-medium ${validateStep3(state.formData).isValid ? 'text-green-600' : 'text-muted-foreground'}`}>
              {validateStep3(state.formData).isValid ? 'Complete' : 'In Progress'}
            </span>
          </div>
          <div className="mt-2 w-full bg-muted rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                validateStep3(state.formData).isValid ? 'bg-green-500 w-full' : 'bg-green-500 w-3/4'
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  )
}