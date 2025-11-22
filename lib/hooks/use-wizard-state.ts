import { useState, useCallback } from "react"
import { OrderFormData } from "@/lib/types/order"

// Wizard state interface
export interface WizardState {
  currentStep: number
  totalSteps: number
  formData: Partial<OrderFormData>
  stepValidation: Record<number, boolean>
  stepErrors: Record<number, string[]>
}

// Wizard actions interface
export interface WizardActions {
  updateFormData: (updates: Partial<OrderFormData>) => void
  updateStepValidation: (step: number, isValid: boolean) => void
  addStepError: (step: number, error: string) => void
  clearStepErrors: (step: number) => void
  goToStep: (step: number) => void
  goToNextStep: () => void
  goToPreviousStep: () => void
  resetWizard: () => void
  canProceedFromStep: (step: number) => boolean
}

// Initial wizard state
const initialWizardState: WizardState = {
  currentStep: 1,
  totalSteps: 4,
  formData: {
    title: "",
    description: "",
    pickupLocation: "",
    deliveryLocation: "",
    customerName: "",
    customerPhone: "",
    parcelCount: 1,
    qrCodeVisible: true,
    customerDeliveryCode: "",
    alerts: [],
    assignmentType: "automatic",
    selectedRiderId: undefined,
    specialNotes: ""
  },
  stepValidation: {
    1: false,
    2: false,
    3: false,
    4: false
  },
  stepErrors: {
    1: [],
    2: [],
    3: [],
    4: []
  }
}

// Custom hook for wizard state management
export function useWizardState(): [WizardState, WizardActions] {
  const [state, setState] = useState<WizardState>(initialWizardState)

  // Update form data with persistence
  const updateFormData = useCallback((updates: Partial<OrderFormData>) => {
    setState(prev => ({
      ...prev,
      formData: { ...prev.formData, ...updates }
    }))
  }, [])

  // Update step validation status
  const updateStepValidation = useCallback((step: number, isValid: boolean) => {
    setState(prev => ({
      ...prev,
      stepValidation: { ...prev.stepValidation, [step]: isValid }
    }))
  }, [])

  // Add error to specific step
  const addStepError = useCallback((step: number, error: string) => {
    setState(prev => ({
      ...prev,
      stepErrors: {
        ...prev.stepErrors,
        [step]: [...(prev.stepErrors[step] || []), error]
      }
    }))
  }, [])

  // Clear errors for specific step
  const clearStepErrors = useCallback((step: number) => {
    setState(prev => ({
      ...prev,
      stepErrors: {
        ...prev.stepErrors,
        [step]: []
      }
    }))
  }, [])

  // Navigate to specific step
  const goToStep = useCallback((step: number) => {
    setState(prev => ({
      ...prev,
      currentStep: Math.max(1, Math.min(prev.totalSteps, step))
    }))
  }, [])

  // Navigate to next step
  const goToNextStep = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentStep: Math.min(prev.totalSteps, prev.currentStep + 1)
    }))
  }, [])

  // Navigate to previous step
  const goToPreviousStep = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentStep: Math.max(1, prev.currentStep - 1)
    }))
  }, [])

  // Reset wizard to initial state
  const resetWizard = useCallback(() => {
    setState(initialWizardState)
  }, [])

  // Check if can proceed from specific step
  const canProceedFromStep = useCallback((step: number) => {
    return state.stepValidation[step] === true && (state.stepErrors[step]?.length || 0) === 0
  }, [state.stepValidation, state.stepErrors])

  const actions: WizardActions = {
    updateFormData,
    updateStepValidation,
    addStepError,
    clearStepErrors,
    goToStep,
    goToNextStep,
    goToPreviousStep,
    resetWizard,
    canProceedFromStep
  }

  return [state, actions]
}

// Validation helpers for each step with detailed error messages
export const validateStep1 = (formData: Partial<OrderFormData>): { isValid: boolean; errors: string[] } => {
  const errors: string[] = []

  if (!formData.title?.trim()) {
    errors.push('Order title is required')
  } else if (formData.title.trim().length < 2 || formData.title.trim().length > 200) {
    errors.push('Order title must be between 2 and 200 characters')
  }

  if (!formData.description?.trim()) {
    errors.push('Order description is required')
  } else if (formData.description.trim().length < 5 || formData.description.trim().length > 500) {
    errors.push('Order description must be between 5 and 500 characters')
  }

  if (!formData.parcelCount || formData.parcelCount < 1 || formData.parcelCount > 50) {
    errors.push('Parcel count must be between 1 and 50')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

export const validateStep2 = (formData: Partial<OrderFormData>): { isValid: boolean; errors: string[] } => {
  const errors: string[] = []

  if (!formData.pickupLocation?.trim()) {
    errors.push('Pickup location is required')
  } else if (formData.pickupLocation.trim().length < 5) {
    errors.push('Pickup location must be at least 5 characters')
  }

  if (!formData.deliveryLocation?.trim()) {
    errors.push('Delivery location is required')
  } else if (formData.deliveryLocation.trim().length < 5) {
    errors.push('Delivery location must be at least 5 characters')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

export const validateStep3 = (formData: Partial<OrderFormData>): { isValid: boolean; errors: string[] } => {
  const errors: string[] = []
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/

  if (!formData.customerName?.trim()) {
    errors.push('Customer name is required')
  } else if (formData.customerName.trim().length < 2) {
    errors.push('Customer name must be at least 2 characters')
  }

  if (!formData.customerPhone?.trim()) {
    errors.push('Customer phone is required')
  } else if (!phoneRegex.test(formData.customerPhone.replace(/[\s\-\(\)]/g, ''))) {
    errors.push('Customer phone must be a valid phone number')
  }

  if (formData.customerDeliveryCode && formData.customerDeliveryCode.trim()) {
    if (formData.customerDeliveryCode.trim().length < 4 || formData.customerDeliveryCode.trim().length > 10) {
      errors.push('Delivery code must be between 4 and 10 characters')
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

export const validateStep4 = (formData: Partial<OrderFormData>): { isValid: boolean; errors: string[] } => {
  const errors: string[] = []

  if (!formData.assignmentType) {
    errors.push('Assignment type is required')
  } else if (formData.assignmentType === 'manual' && !formData.selectedRiderId) {
    errors.push('Please select a rider for manual assignment')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

// Get validation function for specific step
export const getStepValidator = (step: number) => {
  switch (step) {
    case 1: return validateStep1
    case 2: return validateStep2
    case 3: return validateStep3
    case 4: return validateStep4
    default: return () => ({ isValid: false, errors: [] })
  }
}

// Validate all steps and return overall validation status
export const validateAllSteps = (formData: Partial<OrderFormData>): { isValid: boolean; stepErrors: Record<number, string[]> } => {
  const step1Result = validateStep1(formData)
  const step2Result = validateStep2(formData)
  const step3Result = validateStep3(formData)
  const step4Result = validateStep4(formData)

  return {
    isValid: step1Result.isValid && step2Result.isValid && step3Result.isValid && step4Result.isValid,
    stepErrors: {
      1: step1Result.errors,
      2: step2Result.errors,
      3: step3Result.errors,
      4: step4Result.errors
    }
  }
}