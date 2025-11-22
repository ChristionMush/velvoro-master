/**
 * Enhanced Theme Hook
 * 
 * React hook for accessing enhanced theme variables and utilities
 * in components with TypeScript support and runtime theme switching
 */

import { useMemo } from 'react'
import { 
  enhancedTheme, 
  themeCustomProperties,
  getAlertColors,
  getStatusColors,
  getSpacing,
  getTypography,
  getShadow,
  getBorder,
  getTransition,
  type ThemeColors,
  type ThemeSpacing,
  type ThemeTypography,
  type ThemeShadows,
  type ThemeBorders,
  type ThemeTransitions
} from './enhanced-theme-variables'

export interface UseEnhancedThemeReturn {
  // Theme objects
  colors: ThemeColors
  spacing: ThemeSpacing
  typography: ThemeTypography
  shadows: ThemeShadows
  borders: ThemeBorders
  transitions: ThemeTransitions
  
  // Utility functions
  getAlertColors: typeof getAlertColors
  getStatusColors: typeof getStatusColors
  getSpacing: typeof getSpacing
  getTypography: typeof getTypography
  getShadow: typeof getShadow
  getBorder: typeof getBorder
  getTransition: typeof getTransition
  
  // CSS class generators
  getAlertClass: (severity: 'critical' | 'warning' | 'info' | 'success') => string
  getStatusClass: (status: keyof ThemeColors['status']) => string
  getCardClass: (variant: 'primary' | 'secondary' | 'elevated') => string
  getButtonClass: (variant: 'primary' | 'secondary' | 'ghost') => string
  getBadgeClass: (variant: 'primary' | 'success' | 'warning' | 'danger') => string
  
  // Style object generators
  getAlertStyles: (severity: 'critical' | 'warning' | 'info' | 'success') => React.CSSProperties
  getStatusStyles: (status: keyof ThemeColors['status']) => React.CSSProperties
  getCardStyles: (variant: 'primary' | 'secondary' | 'elevated') => React.CSSProperties
  
  // Custom properties for CSS-in-JS
  customProperties: typeof themeCustomProperties
}

/**
 * Hook for accessing enhanced theme variables and utilities
 */
export function useEnhancedTheme(): UseEnhancedThemeReturn {
  const themeUtils = useMemo(() => ({
    // CSS class generators
    getAlertClass: (severity: 'critical' | 'warning' | 'info' | 'success'): string => {
      return `alert-${severity}`
    },
    
    getStatusClass: (status: keyof ThemeColors['status']): string => {
      const statusMap = {
        collecting: 'status-collecting-enhanced',
        inTransit: 'status-in-transit-enhanced',
        delivered: 'status-delivered-enhanced',
        cancelled: 'status-cancelled-enhanced',
        pending: 'status-pending-enhanced'
      }
      return statusMap[status] || statusMap.pending
    },
    
    getCardClass: (variant: 'primary' | 'secondary' | 'elevated'): string => {
      return `card-${variant}`
    },
    
    getButtonClass: (variant: 'primary' | 'secondary' | 'ghost'): string => {
      return `btn-${variant}-enhanced`
    },
    
    getBadgeClass: (variant: 'primary' | 'success' | 'warning' | 'danger'): string => {
      return `badge-${variant}-enhanced`
    },
    
    // Style object generators for CSS-in-JS
    getAlertStyles: (severity: 'critical' | 'warning' | 'info' | 'success'): React.CSSProperties => {
      const colors = getAlertColors(severity)
      return {
        backgroundColor: colors.bg,
        color: colors.text,
        border: `2px solid ${colors.border}`,
        borderRadius: '0.75rem',
        padding: '1rem',
        transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      }
    },
    
    getStatusStyles: (status: keyof ThemeColors['status']): React.CSSProperties => {
      const colors = getStatusColors(status)
      return {
        backgroundColor: colors.bg,
        color: colors.text,
        border: `1px solid ${colors.border}`,
        borderRadius: '0.375rem',
        padding: '0.25rem 0.75rem',
        fontSize: '0.75rem',
        fontWeight: '500',
        lineHeight: '1rem'
      }
    },
    
    getCardStyles: (variant: 'primary' | 'secondary' | 'elevated'): React.CSSProperties => {
      const baseStyles: React.CSSProperties = {
        borderRadius: '0.75rem',
        transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
        border: '1px solid hsl(var(--border))'
      }
      
      switch (variant) {
        case 'primary':
          return {
            ...baseStyles,
            backgroundColor: 'hsl(var(--card))',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
          }
        case 'secondary':
          return {
            ...baseStyles,
            backgroundColor: 'hsl(var(--card) / 0.5)',
            backdropFilter: 'blur(8px)',
            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)'
          }
        case 'elevated':
          return {
            ...baseStyles,
            backgroundColor: 'hsl(var(--card))',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 10px 25px -5px rgba(0, 0, 0, 0.3)'
          }
        default:
          return baseStyles
      }
    }
  }), [])

  return {
    // Theme objects
    colors: enhancedTheme.colors,
    spacing: enhancedTheme.spacing,
    typography: enhancedTheme.typography,
    shadows: enhancedTheme.shadows,
    borders: enhancedTheme.borders,
    transitions: enhancedTheme.transitions,
    
    // Utility functions
    getAlertColors,
    getStatusColors,
    getSpacing,
    getTypography,
    getShadow,
    getBorder,
    getTransition,
    
    // CSS class generators
    ...themeUtils,
    
    // Custom properties
    customProperties: themeCustomProperties
  }
}

/**
 * Hook for applying enhanced theme custom properties to a component
 * Useful for components that need to set CSS custom properties dynamically
 */
export function useThemeCustomProperties() {
  return useMemo(() => {
    const applyCustomProperties = (element: HTMLElement | null) => {
      if (!element) return
      
      Object.entries(themeCustomProperties).forEach(([property, value]) => {
        element.style.setProperty(property, value)
      })
    }
    
    const removeCustomProperties = (element: HTMLElement | null) => {
      if (!element) return
      
      Object.keys(themeCustomProperties).forEach((property) => {
        element.style.removeProperty(property)
      })
    }
    
    return {
      applyCustomProperties,
      removeCustomProperties,
      customProperties: themeCustomProperties
    }
  }, [])
}

/**
 * Hook for responsive theme utilities
 */
export function useResponsiveTheme() {
  return useMemo(() => {
    const getResponsiveSpacing = (
      mobile: keyof ThemeSpacing,
      tablet?: keyof ThemeSpacing,
      desktop?: keyof ThemeSpacing
    ) => {
      return {
        mobile: getSpacing(mobile),
        tablet: getSpacing(tablet || mobile),
        desktop: getSpacing(desktop || tablet || mobile)
      }
    }
    
    const getResponsiveTypography = (
      mobile: keyof ThemeTypography,
      tablet?: keyof ThemeTypography,
      desktop?: keyof ThemeTypography
    ) => {
      return {
        mobile: getTypography(mobile),
        tablet: getTypography(tablet || mobile),
        desktop: getTypography(desktop || tablet || mobile)
      }
    }
    
    const getBreakpointClasses = (
      mobile: string,
      tablet?: string,
      desktop?: string
    ) => {
      const classes = [mobile]
      if (tablet) classes.push(`md:${tablet}`)
      if (desktop) classes.push(`lg:${desktop}`)
      return classes.join(' ')
    }
    
    return {
      getResponsiveSpacing,
      getResponsiveTypography,
      getBreakpointClasses
    }
  }, [])
}

/**
 * Hook for theme-aware animations
 */
export function useThemeAnimations() {
  return useMemo(() => {
    const fadeIn = {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      transition: { duration: 0.3, ease: 'easeInOut' }
    }
    
    const slideUp = {
      initial: { opacity: 0, y: 10 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.3, ease: 'easeOut' }
    }
    
    const scaleIn = {
      initial: { opacity: 0, scale: 0.95 },
      animate: { opacity: 1, scale: 1 },
      transition: { duration: 0.2, ease: 'easeOut' }
    }
    
    const hoverLift = {
      whileHover: { 
        y: -1,
        transition: { duration: 0.2, ease: 'easeOut' }
      }
    }
    
    const tapScale = {
      whileTap: { 
        scale: 0.98,
        transition: { duration: 0.1, ease: 'easeInOut' }
      }
    }
    
    return {
      fadeIn,
      slideUp,
      scaleIn,
      hoverLift,
      tapScale
    }
  }, [])
}