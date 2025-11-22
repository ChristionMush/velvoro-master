"use client"

import React from "react"
import { Loader2, Clock, Wifi, WifiOff } from "lucide-react"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

// Loading spinner component
export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function LoadingSpinner({ size = 'md', className }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8'
  }

  return (
    <Loader2 
      className={cn(
        'animate-spin text-gray-500',
        sizeClasses[size],
        className
      )}
    />
  )
}

// Inline loading state for buttons and small components
export interface InlineLoadingProps {
  isLoading: boolean
  children: React.ReactNode
  loadingText?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function InlineLoading({ 
  isLoading, 
  children, 
  loadingText,
  size = 'sm',
  className 
}: InlineLoadingProps) {
  if (!isLoading) {
    return <>{children}</>
  }

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <LoadingSpinner size={size} />
      {loadingText && (
        <span className="text-sm text-gray-600">{loadingText}</span>
      )}
    </div>
  )
}

// Full page loading state
export interface PageLoadingProps {
  title?: string
  message?: string
  showProgress?: boolean
  progress?: number
  className?: string
}

export function PageLoading({ 
  title = 'Loading...', 
  message,
  showProgress = false,
  progress = 0,
  className 
}: PageLoadingProps) {
  return (
    <div className={cn(
      'flex items-center justify-center min-h-[400px] p-8',
      className
    )}>
      <div className="text-center space-y-4 max-w-md">
        <LoadingSpinner size="lg" className="mx-auto" />
        
        <div className="space-y-2">
          <h3 className="text-lg font-medium text-gray-900">{title}</h3>
          {message && (
            <p className="text-sm text-gray-600">{message}</p>
          )}
        </div>

        {showProgress && (
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        )}
      </div>
    </div>
  )
}

// Card loading state
export interface CardLoadingProps {
  title?: string
  message?: string
  lines?: number
  className?: string
}

export function CardLoading({ 
  title = 'Loading...', 
  message,
  lines = 3,
  className 
}: CardLoadingProps) {
  return (
    <Card className={className}>
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <LoadingSpinner size="md" />
            <div>
              <h3 className="font-medium">{title}</h3>
              {message && (
                <p className="text-sm text-gray-600">{message}</p>
              )}
            </div>
          </div>
          
          {/* Skeleton lines */}
          <div className="space-y-2">
            {Array.from({ length: lines }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  'h-4 bg-gray-200 rounded animate-pulse',
                  i === lines - 1 ? 'w-3/4' : 'w-full'
                )}
              />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Skeleton loading for lists and grids
export interface SkeletonProps {
  className?: string
  lines?: number
  avatar?: boolean
}

export function Skeleton({ className, lines = 1, avatar = false }: SkeletonProps) {
  return (
    <div className={cn('animate-pulse', className)}>
      <div className="flex items-start space-x-4">
        {avatar && (
          <div className="rounded-full bg-gray-200 h-10 w-10" />
        )}
        <div className="flex-1 space-y-2">
          {Array.from({ length: lines }).map((_, i) => (
            <div
              key={i}
              className={cn(
                'h-4 bg-gray-200 rounded',
                i === 0 ? 'w-3/4' : i === lines - 1 ? 'w-1/2' : 'w-full'
              )}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

// Loading state with retry functionality
export interface LoadingWithRetryProps {
  isLoading: boolean
  error?: string | null
  onRetry?: () => void
  title?: string
  message?: string
  retryText?: string
  className?: string
}

export function LoadingWithRetry({
  isLoading,
  error,
  onRetry,
  title = 'Loading...',
  message,
  retryText = 'Try Again',
  className
}: LoadingWithRetryProps) {
  if (error) {
    return (
      <div className={cn('text-center p-6 space-y-4', className)}>
        <div className="text-red-500">
          <WifiOff className="h-8 w-8 mx-auto mb-2" />
          <h3 className="font-medium">Failed to Load</h3>
          <p className="text-sm text-gray-600 mt-1">{error}</p>
        </div>
        {onRetry && (
          <Button onClick={onRetry} variant="outline" size="sm">
            {retryText}
          </Button>
        )}
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className={cn('text-center p-6 space-y-4', className)}>
        <LoadingSpinner size="lg" className="mx-auto" />
        <div>
          <h3 className="font-medium text-gray-900">{title}</h3>
          {message && (
            <p className="text-sm text-gray-600 mt-1">{message}</p>
          )}
        </div>
      </div>
    )
  }

  return null
}

// Progress indicator for multi-step operations
export interface ProgressIndicatorProps {
  steps: string[]
  currentStep: number
  completedSteps?: number[]
  className?: string
}

export function ProgressIndicator({
  steps,
  currentStep,
  completedSteps = [],
  className
}: ProgressIndicatorProps) {
  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex justify-between text-sm text-gray-600">
        <span>Step {currentStep + 1} of {steps.length}</span>
        <span>{Math.round(((currentStep + 1) / steps.length) * 100)}% Complete</span>
      </div>
      
      <div className="space-y-2">
        {steps.map((step, index) => {
          const isCompleted = completedSteps.includes(index)
          const isCurrent = index === currentStep
          const isPending = index > currentStep
          
          return (
            <div
              key={index}
              className={cn(
                'flex items-center gap-3 p-2 rounded',
                isCurrent && 'bg-blue-50',
                isCompleted && 'bg-green-50'
              )}
            >
              <div className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium',
                isCompleted && 'bg-green-500 text-white',
                isCurrent && 'bg-blue-500 text-white',
                isPending && 'bg-gray-200 text-gray-500'
              )}>
                {isCompleted ? '✓' : index + 1}
              </div>
              
              <span className={cn(
                'text-sm',
                isCompleted && 'text-green-700',
                isCurrent && 'text-blue-700 font-medium',
                isPending && 'text-gray-500'
              )}>
                {step}
              </span>
              
              {isCurrent && (
                <LoadingSpinner size="sm" className="ml-auto" />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// Connection status indicator
export interface ConnectionStatusProps {
  isConnected: boolean
  isConnecting?: boolean
  label?: string
  className?: string
}

export function ConnectionStatus({
  isConnected,
  isConnecting = false,
  label = 'Connection',
  className
}: ConnectionStatusProps) {
  return (
    <div className={cn('flex items-center gap-2 text-sm', className)}>
      {isConnecting ? (
        <>
          <LoadingSpinner size="sm" />
          <span className="text-yellow-600">Connecting...</span>
        </>
      ) : isConnected ? (
        <>
          <Wifi className="h-4 w-4 text-green-500" />
          <span className="text-green-600">{label} Active</span>
        </>
      ) : (
        <>
          <WifiOff className="h-4 w-4 text-red-500" />
          <span className="text-red-600">{label} Disconnected</span>
        </>
      )}
    </div>
  )
}