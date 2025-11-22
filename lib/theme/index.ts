/**
 * Enhanced Theme System - Main Export
 * 
 * Centralized export for all enhanced theme utilities, components, and hooks
 */

// Core theme variables and utilities
export {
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

// React hooks for theme usage
export {
  useEnhancedTheme,
  useThemeCustomProperties,
  useResponsiveTheme,
  useThemeAnimations,
  type UseEnhancedThemeReturn
} from './use-enhanced-theme'

// Theme provider and context
export {
  EnhancedThemeProvider,
  useThemeContext,
  withEnhancedTheme,
  ThemedComponent,
  StatusIndicator,
  AlertComponent,
  injectThemeCustomProperties,
  useThemeInitialization
} from './theme-provider'

// CSS classes are imported automatically via globals.css

/**
 * Quick start guide for using the enhanced theme system:
 * 
 * 1. Wrap your app with EnhancedThemeProvider:
 *    <EnhancedThemeProvider>
 *      <App />
 *    </EnhancedThemeProvider>
 * 
 * 2. Use theme hooks in components:
 *    const { getCardClass, getButtonClass } = useEnhancedTheme()
 * 
 * 3. Apply theme classes:
 *    <Card className={getCardClass('elevated')}>
 *      <Button className={getButtonClass('primary')}>
 * 
 * 4. Use themed components:
 *    <ThemedComponent variant="card" style="elevated">
 *      <StatusIndicator status="inTransit">In Transit</StatusIndicator>
 *    </ThemedComponent>
 * 
 * 5. CSS classes are available globally:
 *    <div className="card-elevated">
 *    <button className="btn-primary-enhanced">
 *    <span className="status-in-transit-enhanced">
 */

// Utility functions for common theme operations
export const themeUtils = {
  /**
   * Get combined class names for a component with theme support
   */
  combineClasses: (...classes: (string | undefined | null | false)[]): string => {
    return classes.filter(Boolean).join(' ')
  },

  /**
   * Get responsive classes for different breakpoints
   */
  getResponsiveClasses: (
    mobile: string,
    tablet?: string,
    desktop?: string
  ): string => {
    const classes = [mobile]
    if (tablet) classes.push(`md:${tablet}`)
    if (desktop) classes.push(`lg:${desktop}`)
    return classes.join(' ')
  },

  /**
   * Get theme-aware focus classes
   */
  getFocusClasses: (): string => {
    return 'focus-ring-enhanced'
  },

  /**
   * Get theme-aware animation classes
   */
  getAnimationClasses: (animation: 'fadeIn' | 'slideUp' | 'scaleIn'): string => {
    return `animate-${animation.toLowerCase()}-enhanced`
  }
}

// Constants for common theme values
export const THEME_CONSTANTS = {
  BREAKPOINTS: {
    mobile: '768px',
    tablet: '1024px',
    desktop: '1200px'
  },
  SPACING: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1rem',
    xl: '1.5rem',
    '2xl': '2rem'
  },
  TRANSITIONS: {
    fast: '150ms',
    default: '200ms',
    slow: '300ms'
  },
  Z_INDEX: {
    dropdown: 1000,
    sticky: 1020,
    fixed: 1030,
    modal: 1040,
    popover: 1050,
    tooltip: 1060
  }
} as const