"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, Clock, MapPin, Phone, RotateCcw, X, CheckCircle, Wifi, WifiOff, User, Package } from "lucide-react"
import { PickupAlert } from "@/lib/types"
import { useRealTimeNotifications } from "@/lib/hooks/use-real-time-notifications"
import { PickupAlertNotification } from "@/lib/services/real-time-notification-service"
import { ErrorBoundary } from "@/components/ui/error-boundary"
import { useSuccessNotification, useWarningNotification } from "@/components/ui/notification"
import { ConnectionStatus } from "@/components/ui/loading-state"
import { useEnhancedTheme } from "@/lib/theme/use-enhanced-theme"

interface PickupMonitoringWidgetProps {
  alerts: PickupAlert[]
  onAlertAction: (orderId: string, action: 'reassign' | 'contact' | 'dismiss') => void
  refreshInterval?: number
  className?: string
  token?: string
  enableRealTime?: boolean
}

interface ConfirmationDialog {
  isOpen: boolean
  orderId: string | null
  action: 'reassign' | 'contact' | 'dismiss' | null
  orderTitle: string
  riderName: string
}

export default function PickupMonitoringWidget({
  alerts,
  onAlertAction,
  refreshInterval = 30000, // 30 seconds default
  className = "",
  token,
  enableRealTime = true
}: PickupMonitoringWidgetProps) {
  // Enhanced theme
  const { getCardClass, getBadgeClass, getButtonClass } = useEnhancedTheme()
  const [sortedAlerts, setSortedAlerts] = useState<PickupAlert[]>([])
  const [realtimeAlerts, setRealtimeAlerts] = useState<PickupAlert[]>([])
  const [confirmDialog, setConfirmDialog] = useState<ConfirmationDialog>({
    isOpen: false,
    orderId: null,
    action: null,
    orderTitle: "",
    riderName: ""
  })

  // Notifications
  const showSuccess = useSuccessNotification()
  const showWarning = useWarningNotification()

  // Real-time notifications hook
  const {
    isConnected: isRealtimeConnected,
    isConnecting: isRealtimeConnecting,
    error: realtimeError,
    connect: connectRealtime,
    disconnect: disconnectRealtime
  } = useRealTimeNotifications({
    token: token || '',
    autoConnect: enableRealTime && !!token,
    onPickupAlert: (notification: PickupAlertNotification) => {
      const { alert, action } = notification.data;
      
      setRealtimeAlerts(prev => {
        if (action === 'new') {
          // Add new alert if not already present
          const exists = prev.some(a => a.orderId === alert.orderId);
          return exists ? prev : [...prev, alert];
        } else if (action === 'updated') {
          // Update existing alert
          return prev.map(a => a.orderId === alert.orderId ? alert : a);
        } else if (action === 'resolved') {
          // Remove resolved alert
          return prev.filter(a => a.orderId !== alert.orderId);
        }
        return prev;
      });
    },
    onConnectionChange: (status, message) => {
      console.log(`Real-time notifications ${status}: ${message}`);
    }
  })

  // Combine and sort alerts from both sources
  useEffect(() => {
    // Merge alerts from props and real-time updates
    const allAlerts = [...alerts];
    
    // Add real-time alerts that aren't already in the props alerts
    for (const rtAlert of realtimeAlerts) {
      const exists = allAlerts.some(a => a.orderId === rtAlert.orderId);
      if (!exists) {
        allAlerts.push(rtAlert);
      }
    }
    
    // Sort and prioritize alerts
    const sorted = allAlerts.sort((a, b) => {
      // First priority: Most overdue (highest timeOverdue)
      if (a.timeOverdue !== b.timeOverdue) {
        return b.timeOverdue - a.timeOverdue
      }
      
      // Second priority: Assigned time (oldest first)
      return new Date(a.assignedAt).getTime() - new Date(b.assignedAt).getTime()
    })
    
    setSortedAlerts(sorted)
  }, [alerts, realtimeAlerts])

  // Format overdue time for display
  const formatOverdueTime = (minutes: number): string => {
    if (minutes < 60) {
      return `${minutes}m`
    }
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`
  }

  // Get severity level based on overdue time
  const getSeverity = (minutes: number): 'warning' | 'critical' => {
    return minutes >= 30 ? 'critical' : 'warning'
  }

  // Get severity styling using enhanced theme
  const getSeverityStyle = (severity: 'warning' | 'critical'): string => {
    return severity === 'critical' ? 'alert-critical' : 'alert-warning'
  }

  // Get severity icon for visual distinction
  const getSeverityIcon = (severity: 'warning' | 'critical') => {
    return severity === 'critical' 
      ? <AlertTriangle className="h-5 w-5 text-red-300/90 animate-pulse" />
      : <Clock className="h-5 w-5 text-orange-300/90" />
  }

  // Handle action button click
  const handleActionClick = (alert: PickupAlert, action: 'reassign' | 'contact' | 'dismiss') => {
    setConfirmDialog({
      isOpen: true,
      orderId: alert.orderId,
      action,
      orderTitle: alert.orderTitle,
      riderName: alert.riderName
    })
  }

  // Handle confirmation
  const handleConfirmAction = () => {
    if (confirmDialog.orderId && confirmDialog.action) {
      onAlertAction(confirmDialog.orderId, confirmDialog.action)
      
      // Show appropriate notification
      const actionConfig = getActionConfig(confirmDialog.action)
      if (confirmDialog.action === 'dismiss') {
        showSuccess('Alert Dismissed', `Alert for ${confirmDialog.orderTitle} has been dismissed.`)
      } else if (confirmDialog.action === 'reassign') {
        showWarning('Order Reassigned', `${confirmDialog.orderTitle} has been unassigned and will be reassigned to another rider.`)
      } else if (confirmDialog.action === 'contact') {
        showSuccess('Rider Contacted', `Contact initiated with ${confirmDialog.riderName} about ${confirmDialog.orderTitle}.`)
      }
      
      setConfirmDialog({
        isOpen: false,
        orderId: null,
        action: null,
        orderTitle: "",
        riderName: ""
      })
    }
  }

  // Handle cancel confirmation
  const handleCancelAction = () => {
    setConfirmDialog({
      isOpen: false,
      orderId: null,
      action: null,
      orderTitle: "",
      riderName: ""
    })
  }

  // Get action button text and styling
  const getActionConfig = (action: 'reassign' | 'contact' | 'dismiss') => {
    switch (action) {
      case 'reassign':
        return {
          text: 'Reassign',
          icon: RotateCcw,
          variant: 'default' as const,
          confirmText: 'Reassign Order',
          confirmMessage: 'This will unassign the current rider and find a new rider for this order.'
        }
      case 'contact':
        return {
          text: 'Contact',
          icon: Phone,
          variant: 'outline' as const,
          confirmText: 'Contact Rider',
          confirmMessage: 'This will initiate contact with the rider about the overdue pickup.'
        }
      case 'dismiss':
        return {
          text: 'Dismiss',
          icon: X,
          variant: 'outline' as const,
          confirmText: 'Dismiss Alert',
          confirmMessage: 'This will remove the alert from your monitoring dashboard.'
        }
    }
  }

  // Check if compact mode is enabled
  const isCompact = className.includes('compact-widget')

  if (sortedAlerts.length === 0) {
    return (
      <ErrorBoundary>
        <Card className={`${getCardClass('elevated')} bg-green-900/95 border-green-700/50 backdrop-blur-sm ${className}`}>
          <CardHeader className={isCompact ? "pb-3 px-4 pt-4" : "pb-5 px-6 pt-6"}>
            <div className="flex items-center gap-3">
              <div className={`${isCompact ? "p-2" : "p-3"} rounded-xl bg-green-600 shadow-lg`}>
                <CheckCircle className={`${isCompact ? "h-4 w-4" : "h-6 w-6"} text-white`} />
              </div>
              <div className="flex-1">
                <CardTitle className={`${isCompact ? "text-sm" : "text-xl"} font-bold text-white mb-1`}>
                  {isCompact ? "Pickup Status" : "Pickup Monitoring"}
                </CardTitle>
                <CardDescription className={`text-green-200 ${isCompact ? "text-xs" : "text-base"} font-medium`}>
                  {isCompact ? "All on schedule" : "No overdue pickups at this time"}
                  {enableRealTime && isRealtimeConnected && (
                    <span className="text-green-300 ml-2 font-semibold">• Live</span>
                  )}
                </CardDescription>
              </div>
              {enableRealTime && !isCompact && (
                <ConnectionStatus
                  isConnected={isRealtimeConnected}
                  isConnecting={isRealtimeConnecting}
                  label="Real-time updates"
                />
              )}
            </div>
          </CardHeader>
          {!isCompact && (
            <CardContent className="px-6 pb-6">
              <div className="text-center py-10">
                <div className="p-5 rounded-full bg-green-600/20 border border-green-500/30 w-fit mx-auto mb-6">
                  <Clock className="h-10 w-10 text-green-400" />
                </div>
                <p className="text-white font-semibold text-lg mb-2">All pickups are on schedule</p>
                <p className="text-base text-green-200 font-medium">Great job keeping deliveries on track!</p>
              </div>
            </CardContent>
          )}
        </Card>
      </ErrorBoundary>
    )
  }

  return (
    <ErrorBoundary>
      <Card className={`${getCardClass('elevated')} bg-gray-900/95 border-gray-700/50 backdrop-blur-sm overflow-hidden ${className}`}>
        <CardHeader className={isCompact ? "pb-3 px-4 pt-4" : "pb-5 px-6 pt-6"}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`${isCompact ? "p-1.5" : "p-2"} rounded-md`}>
                <Package className={`${isCompact ? "h-4 w-4" : "h-6 w-6"} text-red-400`} />
              </div>
              <div>
                <CardTitle className={`${isCompact ? "text-sm" : "text-xl"} font-bold text-white flex items-center gap-2 mb-1`}>
                  {isCompact ? "Overdue Pickups" : "Pickup Monitoring"}
                </CardTitle>
                <CardDescription className={`text-gray-300 ${isCompact ? "text-xs" : "text-base"} font-medium`}>
                  {enableRealTime && isRealtimeConnected && (
                    <span className="text-green-400 ml-2 font-semibold">• Live</span>
                  )}
                </CardDescription>
              </div>
            </div>
            {enableRealTime && !isCompact && (
              <ConnectionStatus
                isConnected={isRealtimeConnected}
                isConnecting={isRealtimeConnecting}
                label="Real-time updates"
              />
            )}
          </div>
        </CardHeader>
      <CardContent className={`${isCompact ? "space-y-2 p-3" : "space-y-4 p-6"} scrollbar-hidden overflow-y-auto max-h-[calc(100vh-400px)]`}>
        {sortedAlerts.map((alert) => {
          const severity = getSeverity(alert.timeOverdue)
          
          return (
            <div
              key={alert.orderId}
              className={`p-4 rounded-xl backdrop-blur-md border shadow-lg ${
                severity === 'critical' 
                  ? 'bg-red-900/30 border-red-700/40' 
                  : 'bg-orange-900/30 border-orange-700/40'
              }`}
            >
              {/* Alert Header */}
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {getSeverityIcon(severity)}
                    <h4 className="font-bold text-lg text-white leading-tight">
                      {alert.orderNumber}
                    </h4>
                    <span className={`text-base font-medium ${severity === 'critical' ? 'text-red-300/80' : 'text-orange-300/80'} ml-auto`}>
                      {formatOverdueTime(alert.timeOverdue)}
                    </span>
                  </div>
                  {!isCompact && (
                    <p className="text-sm text-white/90 font-medium">
                      Order #{alert.orderNumber}
                    </p>
                  )}
                </div>
              </div>

              {/* Alert Details */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-base text-white">
                  <MapPin className="h-4 w-4 flex-shrink-0" />
                  <span className="font-medium">Rider:</span>
                  <span className="font-medium truncate">{alert.riderName}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className={`flex gap-3 pt-2`}>
                <Button
                  size="sm"
                  onClick={() => handleActionClick(alert, 'reassign')}
                  className={`flex-1 h-10 backdrop-blur-sm font-medium rounded-lg transition-all duration-200 ${
                    severity === 'critical'
                      ? 'bg-red-800/40 hover:bg-red-800/60 text-white border border-red-600/50 hover:border-red-500/70'
                      : 'bg-orange-800/40 hover:bg-orange-800/60 text-white border border-orange-600/50 hover:border-orange-500/70'
                  }`}
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Reassign
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleActionClick(alert, 'contact')}
                  className={`flex-1 h-10 backdrop-blur-sm font-medium rounded-lg transition-all duration-200 ${
                    severity === 'critical'
                      ? 'bg-red-800/40 hover:bg-red-800/60 text-white border border-red-600/50 hover:border-red-500/70'
                      : 'bg-orange-800/40 hover:bg-orange-800/60 text-white border border-orange-600/50 hover:border-orange-500/70'
                  }`}
                >
                  <Phone className="h-4 w-4 mr-2" />
                  Call
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleActionClick(alert, 'dismiss')}
                  aria-label="Dismiss alert"
                  className={`h-10 px-4 backdrop-blur-sm font-medium rounded-lg transition-all duration-200 ${
                    severity === 'critical'
                      ? 'bg-red-800/40 hover:bg-red-800/60 text-white border border-red-600/50 hover:border-red-500/70'
                      : 'bg-orange-800/40 hover:bg-orange-800/60 text-white border border-orange-600/50 hover:border-orange-500/70'
                  }`}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )
        })}

        {/* Enhanced Confirmation Dialog */}
        {confirmDialog.isOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div 
              className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden"
              role="dialog" 
              aria-modal="true"
            >
              {/* Header with gradient background */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
                <div className="flex items-center gap-3">
                  {confirmDialog.action === 'reassign' && <RotateCcw className="h-6 w-6" />}
                  {confirmDialog.action === 'contact' && <Phone className="h-6 w-6" />}
                  {confirmDialog.action === 'dismiss' && <X className="h-6 w-6" />}
                  <h3 className="text-xl font-bold">
                    {confirmDialog.action && getActionConfig(confirmDialog.action).confirmText}
                  </h3>
                </div>
              </div>
              
              {/* Content */}
              <div className="p-6">
                <p className="text-gray-300 mb-4 text-base leading-relaxed">
                  {confirmDialog.action && getActionConfig(confirmDialog.action).confirmMessage}
                </p>
                
                {/* Order details card */}
                <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-blue-600/20 rounded-lg">
                      <Package className="h-5 w-5 text-blue-400" />
                    </div>
                    <div className="flex-1">
                      <p className="text-white font-semibold text-lg mb-1">{confirmDialog.orderTitle}</p>
                      <div className="flex items-center gap-2 text-gray-400 text-sm">
                        <User className="h-4 w-4" />
                        <span>Rider: {confirmDialog.riderName}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex gap-3">
                  <Button
                    onClick={handleConfirmAction}
                    className={`flex-1 h-12 text-base font-semibold rounded-xl transition-all duration-200 ${
                      confirmDialog.action === 'reassign' 
                        ? 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-lg hover:shadow-red-500/25' 
                        : confirmDialog.action === 'contact'
                        ? 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-blue-500/25'
                        : 'bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white shadow-lg hover:shadow-gray-500/25'
                    }`}
                  >
                    {confirmDialog.action === 'reassign' && <RotateCcw className="h-5 w-5 mr-2" />}
                    {confirmDialog.action === 'contact' && <Phone className="h-5 w-5 mr-2" />}
                    {confirmDialog.action === 'dismiss' && <X className="h-5 w-5 mr-2" />}
                    {confirmDialog.action && getActionConfig(confirmDialog.action).confirmText}
                  </Button>
                  <Button
                    onClick={handleCancelAction}
                    variant="outline"
                    className="flex-1 h-12 text-base font-semibold rounded-xl border-gray-600 text-gray-300 hover:bg-gray-800 hover:border-gray-500 transition-all duration-200"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
    </ErrorBoundary>
  )
}