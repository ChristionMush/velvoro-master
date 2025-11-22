"use client"

import { useState, useCallback, useRef } from "react"
import { useErrorNotification } from "@/components/ui/notification"

// Error types
export interface AppError {
  code: string
  message: string
  field?: string
  details?: Record<string, any>
  timestamp?: Date
  retryable?: boolean
}

export interface ValidationError extends AppError {
  field: string
}

export interface NetworkError extends AppError {
  status?: number
  statusText?: string
}

// Error handling state
interface ErrorState {
  errors: AppError[]
  hasErrors: boolean
  isRetrying: boolean
  retryCount: number
}

// Error handling options
interface ErrorHandlingOptions {
  showNotifications?: boolean
  maxRetries?: number
  retryDelay?: number
  onError?: (error: AppError) => void
  onRetry?: (retryCount: number) => void
  onMaxRetriesReached?: (error: AppError) => void
}

// Main error handling hook
export function useErrorHandling(options: ErrorHandlingOptions = {}) {
  const {
    showNotifications = true,
    maxRetries = 3,
    retryDelay = 1000,
    onError,
    onRetry,
    onMaxRetriesReached
  } = options

  const showErrorNotification = useErrorNotification()
  const retryTimeoutRef = useRef<NodeJS.Timeout>()

  const [state, setState] = useState<ErrorState>({
    errors: [],
    hasErrors: false,
    isRetrying: false,
    retryCount: 0
  })

  // Add error to state
  const addError = useCallback((error: AppError) => {
    const errorWithTimestamp = {
      ...error,
      timestamp: error.timestamp || new Date()
    }

    setState(prev => ({
      ...prev,
      errors: [...prev.errors, errorWithTimestamp],
      hasErrors: true
    }))

    // Show notification if enabled
    if (showNotifications) {
      showErrorNotification(
        error.message,
        error.details?.description,
        {
          persistent: !error.retryable,
          action: error.retryable ? {
            label: 'Retry',
            onClick: () => handleRetry(error)
          } : undefined
        }
      )
    }

    // Call error callback
    onError?.(errorWithTimestamp)
  }, [showNotifications, showErrorNotification, onError])

  // Clear all errors
  const clearErrors = useCallback(() => {
    setState(prev => ({
      ...prev,
      errors: [],
      hasErrors: false,
      retryCount: 0
    }))

    // Clear retry timeout
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current)
    }
  }, [])

  // Clear specific error
  const clearError = useCallback((errorCode: string) => {
    setState(prev => ({
      ...prev,
      errors: prev.errors.filter(e => e.code !== errorCode),
      hasErrors: prev.errors.filter(e => e.code !== errorCode).length > 0
    }))
  }, [])

  // Handle retry logic
  const handleRetry = useCallback(async (error: AppError, retryFn?: () => Promise<void>) => {
    if (state.retryCount >= maxRetries) {
      onMaxRetriesReached?.(error)
      return false
    }

    setState(prev => ({
      ...prev,
      isRetrying: true,
      retryCount: prev.retryCount + 1
    }))

    onRetry?.(state.retryCount + 1)

    // Wait for retry delay
    await new Promise(resolve => {
      retryTimeoutRef.current = setTimeout(resolve, retryDelay * Math.pow(2, state.retryCount))
    })

    try {
      if (retryFn) {
        await retryFn()
      }
      
      // Clear the specific error on successful retry
      clearError(error.code)
      
      setState(prev => ({
        ...prev,
        isRetrying: false
      }))

      return true
    } catch (retryError) {
      setState(prev => ({
        ...prev,
        isRetrying: false
      }))

      // Add the retry error
      addError(createErrorFromUnknown(retryError))
      return false
    }
  }, [state.retryCount, maxRetries, retryDelay, onRetry, onMaxRetriesReached, clearError, addError])

  // Get errors by field (for form validation)
  const getFieldErrors = useCallback((field: string): ValidationError[] => {
    return state.errors.filter((error): error is ValidationError => 
      'field' in error && error.field === field
    )
  }, [state.errors])

  // Get first error for a field
  const getFieldError = useCallback((field: string): string | undefined => {
    const fieldErrors = getFieldErrors(field)
    return fieldErrors[0]?.message
  }, [getFieldErrors])

  // Check if field has errors
  const hasFieldError = useCallback((field: string): boolean => {
    return getFieldErrors(field).length > 0
  }, [getFieldErrors])

  // Get general (non-field) errors
  const getGeneralErrors = useCallback((): AppError[] => {
    return state.errors.filter(error => !('field' in error))
  }, [state.errors])

  return {
    // State
    errors: state.errors,
    hasErrors: state.hasErrors,
    isRetrying: state.isRetrying,
    retryCount: state.retryCount,

    // Actions
    addError,
    clearErrors,
    clearError,
    handleRetry,

    // Field-specific helpers
    getFieldErrors,
    getFieldError,
    hasFieldError,
    getGeneralErrors
  }
}

// Async operation wrapper with error handling
export function useAsyncOperation<T = any>(
  operation: () => Promise<T>,
  options: ErrorHandlingOptions & {
    onSuccess?: (result: T) => void
    loadingMessage?: string
  } = {}
) {
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<T | null>(null)
  const errorHandling = useErrorHandling(options)

  const execute = useCallback(async (...args: any[]): Promise<T | null> => {
    setIsLoading(true)
    errorHandling.clearErrors()

    try {
      const result = await operation()
      setResult(result)
      options.onSuccess?.(result)
      return result
    } catch (error) {
      const appError = createErrorFromUnknown(error)
      errorHandling.addError(appError)
      return null
    } finally {
      setIsLoading(false)
    }
  }, [operation, errorHandling, options])

  const retry = useCallback(async () => {
    if (errorHandling.errors.length > 0) {
      const lastError = errorHandling.errors[errorHandling.errors.length - 1]
      return errorHandling.handleRetry(lastError, execute)
    }
    return false
  }, [errorHandling, execute])

  return {
    execute,
    retry,
    isLoading,
    result,
    ...errorHandling
  }
}

// Form validation hook with error handling
export function useFormValidation<T extends Record<string, any>>(
  validationSchema: (data: T) => ValidationError[]
) {
  const errorHandling = useErrorHandling({ showNotifications: false })
  const [isValidating, setIsValidating] = useState(false)

  const validate = useCallback(async (data: T): Promise<boolean> => {
    setIsValidating(true)
    errorHandling.clearErrors()

    try {
      const errors = validationSchema(data)
      
      if (errors.length > 0) {
        errors.forEach(error => errorHandling.addError(error))
        return false
      }

      return true
    } catch (error) {
      const appError = createErrorFromUnknown(error)
      errorHandling.addError(appError)
      return false
    } finally {
      setIsValidating(false)
    }
  }, [validationSchema, errorHandling])

  const validateField = useCallback(async (field: keyof T, value: any): Promise<boolean> => {
    const fieldErrors = validationSchema({ [field]: value } as T)
      .filter(error => error.field === field)

    // Clear existing errors for this field
    errorHandling.clearError(`validation_${field}`)

    if (fieldErrors.length > 0) {
      fieldErrors.forEach(error => errorHandling.addError(error))
      return false
    }

    return true
  }, [validationSchema, errorHandling])

  return {
    validate,
    validateField,
    isValidating,
    ...errorHandling
  }
}

// Utility functions for creating errors
export function createValidationError(
  field: string, 
  message: string, 
  code: string = 'VALIDATION_ERROR'
): ValidationError {
  return {
    code: `validation_${field}`,
    message,
    field,
    timestamp: new Date(),
    retryable: false
  }
}

export function createNetworkError(
  message: string,
  status?: number,
  statusText?: string
): NetworkError {
  return {
    code: 'NETWORK_ERROR',
    message,
    status,
    statusText,
    timestamp: new Date(),
    retryable: true
  }
}

export function createErrorFromUnknown(error: unknown): AppError {
  if (error instanceof Error) {
    return {
      code: 'UNKNOWN_ERROR',
      message: error.message,
      details: { stack: error.stack },
      timestamp: new Date(),
      retryable: false
    }
  }

  if (typeof error === 'string') {
    return {
      code: 'UNKNOWN_ERROR',
      message: error,
      timestamp: new Date(),
      retryable: false
    }
  }

  if (typeof error === 'object' && error !== null) {
    const errorObj = error as any
    return {
      code: errorObj.code || 'UNKNOWN_ERROR',
      message: errorObj.message || 'An unknown error occurred',
      field: errorObj.field,
      details: errorObj.details,
      timestamp: new Date(),
      retryable: errorObj.retryable || false
    }
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: 'An unknown error occurred',
    timestamp: new Date(),
    retryable: false
  }
}

// Error boundary integration
export function useErrorBoundaryHandler() {
  const showErrorNotification = useErrorNotification()

  return useCallback((error: Error, errorInfo: any) => {
    const appError = createErrorFromUnknown(error)
    
    showErrorNotification(
      'Application Error',
      'An unexpected error occurred. The page will be refreshed.',
      {
        persistent: true,
        action: {
          label: 'Refresh Page',
          onClick: () => window.location.reload()
        }
      }
    )

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.error('Error Boundary caught error:', error, errorInfo)
    }
  }, [showErrorNotification])
}