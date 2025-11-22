/**
 * Enhanced Theme Provider
 * 
 * React context provider for enhanced theme system
 * Provides theme utilities and CSS custom properties to all child components
 */

import React, { createContext, useContext, useEffect, useRef } from 'react'
import { useEnhancedTheme, useThemeCustomProperties, type UseEnhancedThemeReturn } from './use-enhanced-theme'

interface ThemeProviderContextType extends UseEnhancedThemeReturn {
  // Additional provider-specific methods can be added here
}

const ThemeProviderContext = createContext<ThemeProviderContextType | undefined>(undefined)

interface ThemeProviderProps {
  children: React.ReactNode
  className?: string
}

/**
 * Enhanced Theme Provider Component
 * 
 * Wraps the application with enhanced theme context and applies CSS custom properties
 */
export function EnhancedThemeProvider({ children, className = '' }: ThemeProviderProps) {
  const theme = useEnhancedTheme()
  const { applyCustomProperties } = useThemeCustomProperties()
  const containerRef = useRef<HTMLDivElement>(null)

  // Apply custom properties to the container element
  useEffect(() => {
    if (containerRef.current) {
      applyCustomProperties(containerRef.current)
    }
  }, [applyCustomProperties])

  return (
    <ThemeProviderContext.Provider value={theme}>
      <div ref={containerRef} className={`enhanced-theme-container ${className}`}>
        {children}
      </div>
    </ThemeProviderContext.Provider>
  )
}

/**
 * Hook to access enhanced theme context
 * 
 * @throws Error if used outside of EnhancedThemeProvider
 */
export function useThemeContext(): ThemeProviderContextType {
  const context = useContext(ThemeProviderContext)
  if (context === undefined) {
    throw new Error('useThemeContext must be used within an EnhancedThemeProvider')
  }
  return context
}

/**
 * Higher-order component for enhanced theme support
 */
export function withEnhancedTheme<P extends object>(
  Component: React.ComponentType<P>
): React.ComponentType<P> {
  const WrappedComponent = (props: P) => {
    const theme = useThemeContext()
    return <Component {...props} theme={theme} />
  }
  
  WrappedComponent.displayName = `withEnhancedTheme(${Component.displayName || Component.name})`
  return WrappedComponent
}

/**
 * Theme-aware component wrapper
 * 
 * Automatically applies enhanced theme classes and provides theme utilities
 */
interface ThemedComponentProps {
  children: React.ReactNode
  variant?: 'card' | 'button' | 'badge' | 'input'
  style?: 'primary' | 'secondary' | 'elevated' | 'ghost' | 'success' | 'warning' | 'danger'
  className?: string
  as?: keyof JSX.IntrinsicElements
}

export function ThemedComponent({
  children,
  variant = 'card',
  style = 'primary',
  className = '',
  as: Component = 'div'
}: ThemedComponentProps) {
  const theme = useThemeContext()
  
  const getVariantClass = () => {
    switch (variant) {
      case 'card':
        return theme.getCardClass(style as 'primary' | 'secondary' | 'elevated')
      case 'button':
        return theme.getButtonClass(style as 'primary' | 'secondary' | 'ghost')
      case 'badge':
        return theme.getBadgeClass(style as 'primary' | 'success' | 'warning' | 'danger')
      case 'input':
        return 'input-enhanced'
      default:
        return ''
    }
  }

  const combinedClassName = `${getVariantClass()} ${className}`.trim()

  return (
    <Component className={combinedClassName}>
      {children}
    </Component>
  )
}

/**
 * Theme-aware status indicator component
 */
interface StatusIndicatorProps {
  status: 'collecting' | 'inTransit' | 'delivered' | 'cancelled' | 'pending'
  children: React.ReactNode
  className?: string
}

export function StatusIndicator({ status, children, className = '' }: StatusIndicatorProps) {
  const theme = useThemeContext()
  const statusClass = theme.getStatusClass(status)
  
  return (
    <span className={`${statusClass} ${className}`.trim()}>
      {children}
    </span>
  )
}

/**
 * Theme-aware alert component
 */
interface AlertComponentProps {
  severity: 'critical' | 'warning' | 'info' | 'success'
  children: React.ReactNode
  className?: string
  onClose?: () => void
}

export function AlertComponent({ severity, children, className = '', onClose }: AlertComponentProps) {
  const theme = useThemeContext()
  const alertClass = theme.getAlertClass(severity)
  
  return (
    <div className={`${alertClass} ${className} relative p-4 rounded-lg`.trim()}>
      {children}
      {onClose && (
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-current opacity-70 hover:opacity-100 transition-opacity"
          aria-label="Close alert"
        >
          ×
        </button>
      )}
    </div>
  )
}

/**
 * CSS custom properties injection utility
 * 
 * Injects enhanced theme custom properties into the document head
 */
export function injectThemeCustomProperties() {
  if (typeof document === 'undefined') return

  const { customProperties } = useThemeCustomProperties()
  
  // Create or update style element
  let styleElement = document.getElementById('enhanced-theme-custom-properties') as HTMLStyleElement
  if (!styleElement) {
    styleElement = document.createElement('style')
    styleElement.id = 'enhanced-theme-custom-properties'
    document.head.appendChild(styleElement)
  }

  // Generate CSS custom properties
  const cssProperties = Object.entries(customProperties)
    .map(([property, value]) => `  ${property}: ${value};`)
    .join('\n')

  styleElement.textContent = `:root {\n${cssProperties}\n}`
}

/**
 * Theme initialization hook
 * 
 * Automatically injects custom properties and sets up theme
 */
export function useThemeInitialization() {
  useEffect(() => {
    injectThemeCustomProperties()
  }, [])
}