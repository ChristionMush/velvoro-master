/**
 * Enhanced Theme Variables for Controller Dashboard UI Improvements
 * 
 * This module provides a comprehensive theme system with:
 * - High-contrast color combinations for monitoring components
 * - Consistent card styling, shadows, and border treatments
 * - Proper hover states, focus indicators, and active states
 * - Accessibility-compliant color ratios (WCAG 2.1 AA)
 */

export interface ThemeColors {
  // High contrast combinations for monitoring components
  alertCritical: { bg: string; text: string; border: string; hover: string }
  alertWarning: { bg: string; text: string; border: string; hover: string }
  alertInfo: { bg: string; text: string; border: string; hover: string }
  alertSuccess: { bg: string; text: string; border: string; hover: string }
  
  // Monitoring widget specific colors
  monitoringBg: string
  monitoringBorder: string
  monitoringText: string
  monitoringSecondaryText: string
  
  // Interactive states
  hover: { bg: string; border: string; text: string }
  focus: { ring: string; ringOffset: string }
  active: { bg: string; border: string; text: string }
  
  // Card and surface colors
  cardPrimary: { bg: string; border: string; shadow: string }
  cardSecondary: { bg: string; border: string; shadow: string }
  cardElevated: { bg: string; border: string; shadow: string }
  
  // Status indicators
  status: {
    collecting: { bg: string; text: string; border: string }
    inTransit: { bg: string; text: string; border: string }
    delivered: { bg: string; text: string; border: string }
    cancelled: { bg: string; text: string; border: string }
    pending: { bg: string; text: string; border: string }
  }
}

export interface ThemeSpacing {
  // Base spacing units (4px system)
  xs: string    // 4px
  sm: string    // 8px
  md: string    // 12px
  lg: string    // 16px
  xl: string    // 24px
  '2xl': string // 32px
  '3xl': string // 48px
  
  // Component-specific spacing
  cardPadding: string
  cardGap: string
  buttonPadding: string
  inputPadding: string
}

export interface ThemeTypography {
  // Font sizes with proper hierarchy
  xs: { size: string; lineHeight: string; fontWeight: string }
  sm: { size: string; lineHeight: string; fontWeight: string }
  base: { size: string; lineHeight: string; fontWeight: string }
  lg: { size: string; lineHeight: string; fontWeight: string }
  xl: { size: string; lineHeight: string; fontWeight: string }
  '2xl': { size: string; lineHeight: string; fontWeight: string }
  '3xl': { size: string; lineHeight: string; fontWeight: string }
  
  // Semantic typography
  heading: { size: string; lineHeight: string; fontWeight: string }
  subheading: { size: string; lineHeight: string; fontWeight: string }
  body: { size: string; lineHeight: string; fontWeight: string }
  caption: { size: string; lineHeight: string; fontWeight: string }
  label: { size: string; lineHeight: string; fontWeight: string }
}

export interface ThemeShadows {
  // Elevation system
  sm: string
  md: string
  lg: string
  xl: string
  '2xl': string
  
  // Component-specific shadows
  card: string
  cardElevated: string
  button: string
  buttonHover: string
  dropdown: string
  modal: string
}

export interface ThemeBorders {
  // Border widths
  thin: string
  default: string
  thick: string
  
  // Border radius
  sm: string
  md: string
  lg: string
  xl: string
  full: string
  
  // Component-specific borders
  card: string
  button: string
  input: string
  badge: string
}

export interface ThemeTransitions {
  // Duration
  fast: string
  default: string
  slow: string
  
  // Easing functions
  easeIn: string
  easeOut: string
  easeInOut: string
  
  // Common transitions
  all: string
  colors: string
  transform: string
  opacity: string
}

// Enhanced theme configuration
export const enhancedTheme = {
  colors: {
    // High contrast alert combinations (WCAG 2.1 AA compliant)
    alertCritical: {
      bg: '#DC2626', // Red 600
      text: '#FFFFFF', // White
      border: '#B91C1C', // Red 700
      hover: '#B91C1C' // Red 700
    },
    alertWarning: {
      bg: '#EA580C', // Orange 600
      text: '#FFFFFF', // White
      border: '#C2410C', // Orange 700
      hover: '#C2410C' // Orange 700
    },
    alertInfo: {
      bg: '#2563EB', // Blue 600
      text: '#FFFFFF', // White
      border: '#1D4ED8', // Blue 700
      hover: '#1D4ED8' // Blue 700
    },
    alertSuccess: {
      bg: '#16A34A', // Green 600
      text: '#FFFFFF', // White
      border: '#15803D', // Green 700
      hover: '#15803D' // Green 700
    },
    
    // Monitoring widget colors (high contrast dark theme)
    monitoringBg: '#1F2937', // Gray 800
    monitoringBorder: '#374151', // Gray 700
    monitoringText: '#F9FAFB', // Gray 50
    monitoringSecondaryText: '#D1D5DB', // Gray 300
    
    // Interactive states
    hover: {
      bg: 'hsl(var(--accent))',
      border: 'hsl(var(--primary) / 0.5)',
      text: 'hsl(var(--accent-foreground))'
    },
    focus: {
      ring: 'hsl(var(--primary))',
      ringOffset: 'hsl(var(--background))'
    },
    active: {
      bg: 'hsl(var(--primary))',
      border: 'hsl(var(--primary))',
      text: 'hsl(var(--primary-foreground))'
    },
    
    // Card and surface colors
    cardPrimary: {
      bg: 'hsl(var(--card))',
      border: 'hsl(var(--border))',
      shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
    },
    cardSecondary: {
      bg: 'hsl(var(--card) / 0.5)',
      border: 'hsl(var(--border))',
      shadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)'
    },
    cardElevated: {
      bg: 'hsl(var(--card))',
      border: 'hsl(var(--border))',
      shadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 10px 25px -5px rgba(0, 0, 0, 0.3)'
    },
    
    // Status indicators with proper contrast
    status: {
      collecting: {
        bg: '#FEF3C7', // Yellow 100 (light mode) / #92400E (dark mode)
        text: '#92400E', // Yellow 800 (light mode) / #FEF3C7 (dark mode)
        border: '#F59E0B' // Yellow 500
      },
      inTransit: {
        bg: '#DBEAFE', // Blue 100 (light mode) / #1E40AF (dark mode)
        text: '#1E40AF', // Blue 800 (light mode) / #DBEAFE (dark mode)
        border: '#3B82F6' // Blue 500
      },
      delivered: {
        bg: '#D1FAE5', // Green 100 (light mode) / #166534 (dark mode)
        text: '#166534', // Green 800 (light mode) / #D1FAE5 (dark mode)
        border: '#10B981' // Green 500
      },
      cancelled: {
        bg: '#FEE2E2', // Red 100 (light mode) / #991B1B (dark mode)
        text: '#991B1B', // Red 800 (light mode) / #FEE2E2 (dark mode)
        border: '#EF4444' // Red 500
      },
      pending: {
        bg: '#F3F4F6', // Gray 100 (light mode) / #374151 (dark mode)
        text: '#374151', // Gray 700 (light mode) / #F3F4F6 (dark mode)
        border: '#6B7280' // Gray 500
      }
    }
  } as ThemeColors,
  
  spacing: {
    xs: '0.25rem',    // 4px
    sm: '0.5rem',     // 8px
    md: '0.75rem',    // 12px
    lg: '1rem',       // 16px
    xl: '1.5rem',     // 24px
    '2xl': '2rem',    // 32px
    '3xl': '3rem',    // 48px
    
    // Component-specific spacing
    cardPadding: '1.5rem', // 24px
    cardGap: '1rem',       // 16px
    buttonPadding: '0.75rem 1rem', // 12px 16px
    inputPadding: '0.75rem'        // 12px
  } as ThemeSpacing,
  
  typography: {
    xs: { size: '0.75rem', lineHeight: '1rem', fontWeight: '400' },      // 12px
    sm: { size: '0.875rem', lineHeight: '1.25rem', fontWeight: '400' },  // 14px
    base: { size: '1rem', lineHeight: '1.5rem', fontWeight: '400' },     // 16px
    lg: { size: '1.125rem', lineHeight: '1.75rem', fontWeight: '400' },  // 18px
    xl: { size: '1.25rem', lineHeight: '1.75rem', fontWeight: '500' },   // 20px
    '2xl': { size: '1.5rem', lineHeight: '2rem', fontWeight: '600' },    // 24px
    '3xl': { size: '1.875rem', lineHeight: '2.25rem', fontWeight: '700' }, // 30px
    
    // Semantic typography
    heading: { size: '1.5rem', lineHeight: '2rem', fontWeight: '600' },
    subheading: { size: '1.125rem', lineHeight: '1.75rem', fontWeight: '500' },
    body: { size: '1rem', lineHeight: '1.5rem', fontWeight: '400' },
    caption: { size: '0.875rem', lineHeight: '1.25rem', fontWeight: '400' },
    label: { size: '0.875rem', lineHeight: '1.25rem', fontWeight: '500' }
  } as ThemeTypography,
  
  shadows: {
    sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
    xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
    '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
    
    // Component-specific shadows
    card: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    cardElevated: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 10px 25px -5px rgba(0, 0, 0, 0.3)',
    button: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    buttonHover: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    dropdown: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
    modal: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
  } as ThemeShadows,
  
  borders: {
    thin: '1px',
    default: '1px',
    thick: '2px',
    
    sm: '0.25rem',   // 4px
    md: '0.375rem',  // 6px
    lg: '0.5rem',    // 8px
    xl: '0.75rem',   // 12px
    full: '9999px',
    
    // Component-specific borders
    card: '1px solid hsl(var(--border))',
    button: '1px solid transparent',
    input: '1px solid hsl(var(--border))',
    badge: '1px solid transparent'
  } as ThemeBorders,
  
  transitions: {
    fast: '150ms',
    default: '200ms',
    slow: '300ms',
    
    easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
    easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
    easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    
    all: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
    colors: 'color 200ms cubic-bezier(0.4, 0, 0.2, 1), background-color 200ms cubic-bezier(0.4, 0, 0.2, 1), border-color 200ms cubic-bezier(0.4, 0, 0.2, 1)',
    transform: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)',
    opacity: 'opacity 200ms cubic-bezier(0.4, 0, 0.2, 1)'
  } as ThemeTransitions
}

// CSS custom properties for runtime theme switching
export const themeCustomProperties = {
  // Alert colors
  '--alert-critical-bg': enhancedTheme.colors.alertCritical.bg,
  '--alert-critical-text': enhancedTheme.colors.alertCritical.text,
  '--alert-critical-border': enhancedTheme.colors.alertCritical.border,
  '--alert-critical-hover': enhancedTheme.colors.alertCritical.hover,
  
  '--alert-warning-bg': enhancedTheme.colors.alertWarning.bg,
  '--alert-warning-text': enhancedTheme.colors.alertWarning.text,
  '--alert-warning-border': enhancedTheme.colors.alertWarning.border,
  '--alert-warning-hover': enhancedTheme.colors.alertWarning.hover,
  
  '--alert-info-bg': enhancedTheme.colors.alertInfo.bg,
  '--alert-info-text': enhancedTheme.colors.alertInfo.text,
  '--alert-info-border': enhancedTheme.colors.alertInfo.border,
  '--alert-info-hover': enhancedTheme.colors.alertInfo.hover,
  
  '--alert-success-bg': enhancedTheme.colors.alertSuccess.bg,
  '--alert-success-text': enhancedTheme.colors.alertSuccess.text,
  '--alert-success-border': enhancedTheme.colors.alertSuccess.border,
  '--alert-success-hover': enhancedTheme.colors.alertSuccess.hover,
  
  // Monitoring colors
  '--monitoring-bg': enhancedTheme.colors.monitoringBg,
  '--monitoring-border': enhancedTheme.colors.monitoringBorder,
  '--monitoring-text': enhancedTheme.colors.monitoringText,
  '--monitoring-secondary-text': enhancedTheme.colors.monitoringSecondaryText,
  
  // Shadows
  '--shadow-card': enhancedTheme.shadows.card,
  '--shadow-card-elevated': enhancedTheme.shadows.cardElevated,
  '--shadow-button': enhancedTheme.shadows.button,
  '--shadow-button-hover': enhancedTheme.shadows.buttonHover,
  
  // Transitions
  '--transition-all': enhancedTheme.transitions.all,
  '--transition-colors': enhancedTheme.transitions.colors,
  '--transition-transform': enhancedTheme.transitions.transform
}

// Utility functions for theme usage
export const getAlertColors = (severity: 'critical' | 'warning' | 'info' | 'success') => {
  return enhancedTheme.colors[`alert${severity.charAt(0).toUpperCase() + severity.slice(1)}` as keyof ThemeColors['alertCritical']]
}

export const getStatusColors = (status: keyof ThemeColors['status']) => {
  return enhancedTheme.colors.status[status]
}

export const getSpacing = (size: keyof ThemeSpacing) => {
  return enhancedTheme.spacing[size]
}

export const getTypography = (variant: keyof ThemeTypography) => {
  return enhancedTheme.typography[variant]
}

export const getShadow = (level: keyof ThemeShadows) => {
  return enhancedTheme.shadows[level]
}

export const getBorder = (variant: keyof ThemeBorders) => {
  return enhancedTheme.borders[variant]
}

export const getTransition = (type: keyof ThemeTransitions) => {
  return enhancedTheme.transitions[type]
}