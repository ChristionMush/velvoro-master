"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Package, ChevronLeft, ChevronRight, Check } from "lucide-react"
import { OrderFormData } from "@/lib/types/order"
import { ErrorBoundary } from "@/components/ui/error-boundary"
import { useWizardState, WizardState, WizardActions, validateAllSteps } from "@/lib/hooks/use-wizard-state"
import { sanitizeOrderFormData } from "@/lib/validation/order-validation"
import Step1OrderDetails from "@/components/wizard-steps/step1-order-details"
import Step2Locations from "@/components/wizard-steps/step2-locations"
import Step3CustomerInfo from "@/components/wizard-steps/step3-customer-info"
import Step4Assignment from "@/components/wizard-steps/step4-assignment"

// Step indicator component
interface StepIndicatorProps {
  currentStep: number
  totalSteps: number
  stepTitles: string[]
}

function StepIndicator({ currentStep, totalSteps, stepTitles }: StepIndicatorProps) {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between">
        {Array.from({ length: totalSteps }, (_, index) => {
          const stepNumber = index + 1
          const isActive = stepNumber === currentStep
          const isCompleted = stepNumber < currentStep
          
          return (
            <div key={stepNumber} className="flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium border-2 transition-colors
                    ${isCompleted 
                      ? 'bg-primary border-primary text-primary-foreground' 
                      : isActive 
                        ? 'border-primary text-primary bg-primary/10' 
                        : 'border-muted-foreground/30 text-muted-foreground bg-background'
                    }
                  `}
                >
                  {isCompleted ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    stepNumber
                  )}
                </div>
                <span className={`mt-2 text-xs font-medium ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
                  {stepTitles[index]}
                </span>
              </div>
              {stepNumber < totalSteps && (
                <div 
                  className={`
                    flex-1 h-0.5 mx-4 transition-colors
                    ${isCompleted ? 'bg-primary' : 'bg-muted-foreground/30'}
                  `} 
                />
              )}
            </div>
          )
        })}
      </div>
      <div className="mt-4 text-center">
        <p className="text-sm text-muted-foreground">
          Step {currentStep} of {totalSteps}
        </p>
      </div>
    </div>
  )
}

// Wizard context for step components
export interface WizardContextType {
  state: WizardState
  actions: WizardActions
}

// Navigation controls component
interface NavigationControlsProps {
  currentStep: number
  totalSteps: number
  canProceed: boolean
  isSubmitting: boolean
  onPrevious: () => void
  onNext: () => void
  onSubmit: () => void
}

function NavigationControls({ 
  currentStep, 
  totalSteps, 
  canProceed, 
  isSubmitting,
  onPrevious, 
  onNext, 
  onSubmit 
}: NavigationControlsProps) {
  const isFirstStep = currentStep === 1
  const isLastStep = currentStep === totalSteps

  return (
    <div className="flex justify-between items-center pt-6 border-t border-border">
      <Button
        type="button"
        variant="outline"
        onClick={onPrevious}
        disabled={isFirstStep || isSubmitting}
        className="px-6 h-11"
      >
        <ChevronLeft className="h-4 w-4 mr-2" />
        Previous
      </Button>

      <div className="text-sm text-muted-foreground">
        Step {currentStep} of {totalSteps}
      </div>

      {isLastStep ? (
        <Button
          type="button"
          onClick={onSubmit}
          disabled={!canProceed || isSubmitting}
          className="px-6 h-11"
        >
          {isSubmitting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
              Creating...
            </>
          ) : (
            <>
              <Package className="h-4 w-4 mr-2" />
              Create Order
            </>
          )}
        </Button>
      ) : (
        <Button
          type="button"
          onClick={onNext}
          disabled={!canProceed || isSubmitting}
          className="px-6 h-11"
        >
          Next
          <ChevronRight className="h-4 w-4 ml-2" />
        </Button>
      )}
    </div>
  )
}

// Main wizard component props
interface OrderCreationWizardProps {
  onOrderCreated: (order: any) => void
  onCancel: () => void
  className?: string
}

export default function OrderCreationWizard({ 
  onOrderCreated, 
  onCancel, 
  className 
}: OrderCreationWizardProps) {
  // Step titles for the indicator
  const stepTitles = ["Details", "Locations", "Customer", "Assignment"]
  
  // Wizard state management using custom hook
  const [wizardState, wizardActions] = useWizardState()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Check if current step is valid and can proceed
  const canProceed = wizardActions.canProceedFromStep(wizardState.currentStep)

  // Handle final form submission
  const handleSubmit = async () => {
    // Validate all steps before submission
    const { isValid, stepErrors } = validateAllSteps(wizardState.formData)
    
    if (!isValid) {
      // Update step errors and show validation issues
      Object.entries(stepErrors).forEach(([step, errors]) => {
        const stepNumber = parseInt(step)
        wizardActions.clearStepErrors(stepNumber)
        errors.forEach(error => wizardActions.addStepError(stepNumber, error))
      })
      return
    }

    setIsSubmitting(true)
    
    try {
      // Sanitize form data before submission
      const sanitizedData = sanitizeOrderFormData(wizardState.formData)
      
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sanitizedData)
      })

      const result = await response.json()

      if (response.ok && result.success) {
        onOrderCreated(result.data)
      } else {
        // Handle server validation errors
        if (result.errors && Array.isArray(result.errors)) {
          result.errors.forEach((error: any) => {
            // Map server errors to appropriate steps
            const stepNumber = getStepForField(error.field)
            if (stepNumber) {
              wizardActions.addStepError(stepNumber, error.message)
            }
          })
        } else {
          // Add general error to current step
          wizardActions.addStepError(wizardState.currentStep, result.error || 'An unexpected error occurred')
        }
      }
    } catch (error) {
      console.error('Error creating order:', error)
      wizardActions.addStepError(wizardState.currentStep, 'Network error. Please check your connection and try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Helper function to map field names to step numbers
  const getStepForField = (fieldName: string): number | null => {
    const fieldToStepMap: Record<string, number> = {
      title: 1,
      description: 1,
      parcelCount: 1,
      pickupLocation: 2,
      deliveryLocation: 2,
      customerName: 3,
      customerPhone: 3,
      customerDeliveryCode: 3,
      alerts: 3,
      specialNotes: 3,
      assignmentType: 4,
      selectedRiderId: 4
    }
    return fieldToStepMap[fieldName] || null
  }

  // Create wizard context for step components
  const wizardContext: WizardContextType = {
    state: wizardState,
    actions: wizardActions
  }

  // Render current step content
  const renderStepContent = () => {
    switch (wizardState.currentStep) {
      case 1:
        return <Step1OrderDetails wizardContext={wizardContext} />
      case 2:
        return <Step2Locations wizardContext={wizardContext} />
      case 3:
        return <Step3CustomerInfo wizardContext={wizardContext} />
      case 4:
        return <Step4Assignment wizardContext={wizardContext} />
      default:
        return null
    }
  }

  return (
    <ErrorBoundary>
      <Card className={`velvoro-card-elevated ${className}`}>
        <CardHeader className="pb-6">
          <CardTitle className="flex items-center gap-3 text-xl">
            <div className="p-2 rounded-lg bg-primary/20 border border-primary/30">
              <Package className="h-5 w-5 text-primary" />
            </div>
            Create New Order
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Complete the order creation process step by step. All required fields must be completed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Step Indicator */}
          <StepIndicator 
            currentStep={wizardState.currentStep}
            totalSteps={wizardState.totalSteps}
            stepTitles={stepTitles}
          />

          {/* Step Content */}
          <div className="min-h-[400px]">
            {renderStepContent()}
          </div>

          {/* Navigation Controls */}
          <NavigationControls
            currentStep={wizardState.currentStep}
            totalSteps={wizardState.totalSteps}
            canProceed={canProceed}
            isSubmitting={isSubmitting}
            onPrevious={wizardActions.goToPreviousStep}
            onNext={wizardActions.goToNextStep}
            onSubmit={handleSubmit}
          />

          {/* Cancel Button */}
          <div className="flex justify-center mt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={onCancel}
              disabled={isSubmitting}
              className="text-muted-foreground hover:text-foreground"
            >
              Cancel Order Creation
            </Button>
          </div>
        </CardContent>
      </Card>
    </ErrorBoundary>
  )
}

// Export types for step components
export type { WizardContextType, NavigationControlsProps }