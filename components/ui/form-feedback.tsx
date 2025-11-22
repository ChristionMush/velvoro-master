"use client"

import React from "react"
import { AlertCircle, CheckCircle, AlertTriangle, Info, X } from "lucide-react"
import { cn } from "@/lib/utils"

// Field error display component
export interface FieldErrorProps {
  error?: string
  className?: string
}

export function FieldError({ error, className }: FieldErrorProps) {
  if (!error) return null

  return (
    <div className={cn('flex items-center gap-1 text-sm text-red-600 mt-1', className)}>
      <AlertCircle className="h-3 w-3 flex-shrink-0" />
      <span>{error}</span>
    </div>
  )
}

// Field success display component
export interface FieldSuccessProps {
  message?: string
  className?: string
}

export function FieldSuccess({ message, className }: FieldSuccessProps) {
  if (!message) return null

  return (
    <div className={cn('flex items-center gap-1 text-sm text-green-600 mt-1', className)}>
      <CheckCircle className="h-3 w-3 flex-shrink-0" />
      <span>{message}</span>
    </div>
  )
}

// Field warning display component
export interface FieldWarningProps {
  message?: string
  className?: string
}

export function FieldWarning({ message, className }: FieldWarningProps) {
  if (!message) return null

  return (
    <div className={cn('flex items-center gap-1 text-sm text-yellow-600 mt-1', className)}>
      <AlertTriangle className="h-3 w-3 flex-shrink-0" />
      <span>{message}</span>
    </div>
  )
}

// Field info display component
export interface FieldInfoProps {
  message?: string
  className?: string
}

export function FieldInfo({ message, className }: FieldInfoProps) {
  if (!message) return null

  return (
    <div className={cn('flex items-center gap-1 text-sm text-blue-600 mt-1', className)}>
      <Info className="h-3 w-3 flex-shrink-0" />
      <span>{message}</span>
    </div>
  )
}

// Combined field feedback component
export interface FieldFeedbackProps {
  error?: string
  success?: string
  warning?: string
  info?: string
  className?: string
}

export function FieldFeedback({ 
  error, 
  success, 
  warning, 
  info, 
  className 
}: FieldFeedbackProps) {
  // Priority: error > warning > success > info
  if (error) {
    return <FieldError error={error} className={className} />
  }
  if (warning) {
    return <FieldWarning message={warning} className={className} />
  }
  if (success) {
    return <FieldSuccess message={success} className={className} />
  }
  if (info) {
    return <FieldInfo message={info} className={className} />
  }
  
  return null
}

// Form-level error summary
export interface FormErrorSummaryProps {
  errors: Array<{
    field: string
    message: string
  }>
  title?: string
  className?: string
  onDismiss?: () => void
}

export function FormErrorSummary({ 
  errors, 
  title = 'Please fix the following errors:',
  className,
  onDismiss
}: FormErrorSummaryProps) {
  if (!errors || errors.length === 0) return null

  return (
    <div className={cn(
      'p-4 border border-red-200 bg-red-50 rounded-lg',
      className
    )}>
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h4 className="text-sm font-medium text-red-800 mb-2">{title}</h4>
          <ul className="text-sm text-red-700 space-y-1">
            {errors.map((error, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="text-red-400">•</span>
                <span>
                  <strong className="capitalize">{error.field}:</strong> {error.message}
                </span>
              </li>
            ))}
          </ul>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-red-400 hover:text-red-600 p-1"
            aria-label="Dismiss error summary"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}

// Form success message
export interface FormSuccessProps {
  message: string
  title?: string
  className?: string
  onDismiss?: () => void
}

export function FormSuccess({ 
  message, 
  title = 'Success!',
  className,
  onDismiss
}: FormSuccessProps) {
  return (
    <div className={cn(
      'p-4 border border-green-200 bg-green-50 rounded-lg',
      className
    )}>
      <div className="flex items-start gap-3">
        <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h4 className="text-sm font-medium text-green-800 mb-1">{title}</h4>
          <p className="text-sm text-green-700">{message}</p>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-green-400 hover:text-green-600 p-1"
            aria-label="Dismiss success message"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}

// Character count display
export interface CharacterCountProps {
  current: number
  max: number
  className?: string
  showOnlyWhenNearLimit?: boolean
  warningThreshold?: number
}

export function CharacterCount({ 
  current, 
  max, 
  className,
  showOnlyWhenNearLimit = false,
  warningThreshold = 0.8
}: CharacterCountProps) {
  const percentage = current / max
  const isNearLimit = percentage >= warningThreshold
  const isOverLimit = current > max

  if (showOnlyWhenNearLimit && !isNearLimit) {
    return null
  }

  return (
    <div className={cn(
      'text-xs text-right mt-1',
      isOverLimit ? 'text-red-600' : isNearLimit ? 'text-yellow-600' : 'text-gray-500',
      className
    )}>
      <span className={isOverLimit ? 'font-medium' : ''}>
        {current}/{max}
      </span>
      {isOverLimit && (
        <span className="ml-1">({current - max} over limit)</span>
      )}
    </div>
  )
}

// Validation status indicator
export interface ValidationStatusProps {
  status: 'idle' | 'validating' | 'valid' | 'invalid'
  className?: string
}

export function ValidationStatus({ status, className }: ValidationStatusProps) {
  const getIcon = () => {
    switch (status) {
      case 'validating':
        return <div className="h-3 w-3 border border-blue-500 border-t-transparent rounded-full animate-spin" />
      case 'valid':
        return <CheckCircle className="h-3 w-3 text-green-500" />
      case 'invalid':
        return <AlertCircle className="h-3 w-3 text-red-500" />
      default:
        return null
    }
  }

  const getLabel = () => {
    switch (status) {
      case 'validating':
        return 'Validating...'
      case 'valid':
        return 'Valid'
      case 'invalid':
        return 'Invalid'
      default:
        return ''
    }
  }

  if (status === 'idle') return null

  return (
    <div className={cn('flex items-center gap-1 text-xs', className)}>
      {getIcon()}
      <span className={cn(
        status === 'validating' && 'text-blue-600',
        status === 'valid' && 'text-green-600',
        status === 'invalid' && 'text-red-600'
      )}>
        {getLabel()}
      </span>
    </div>
  )
}

// Form field wrapper with integrated feedback
export interface FormFieldProps {
  label: string
  required?: boolean
  error?: string
  success?: string
  warning?: string
  info?: string
  children: React.ReactNode
  className?: string
  labelClassName?: string
  helpText?: string
}

export function FormField({
  label,
  required = false,
  error,
  success,
  warning,
  info,
  children,
  className,
  labelClassName,
  helpText
}: FormFieldProps) {
  return (
    <div className={cn('space-y-2', className)}>
      <label className={cn(
        'text-sm font-medium text-gray-700',
        labelClassName
      )}>
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      
      {children}
      
      <FieldFeedback 
        error={error}
        success={success}
        warning={warning}
        info={info}
      />
      
      {helpText && !error && !success && !warning && !info && (
        <p className="text-xs text-gray-500">{helpText}</p>
      )}
    </div>
  )
}