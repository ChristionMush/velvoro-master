"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { MapPin, Clock, Package, Users, AlertTriangle, CheckCircle, XCircle, Plus, Star, Phone, RotateCcw } from "lucide-react"
import LiveOrderMap from "@/components/live-order-map"
import { Label } from "@/components/ui/label"
import OrderCreationForm from "@/components/order-creation-form"
import RiderRecommendationPanel from "@/components/rider-recommendation-panel"
import PickupMonitoringWidget from "@/components/pickup-monitoring-widget"
import { Order, PickupAlert, RiderRecommendation } from "@/lib/types"
import { ActionLogViewer } from "@/components/action-log-viewer"
import { ErrorBoundary } from "@/components/ui/error-boundary"
import { NotificationProvider, useSuccessNotification, useErrorNotification } from "@/components/ui/notification"
import { PageLoading } from "@/components/ui/loading-state"
import { useErrorBoundaryHandler } from "@/lib/hooks/use-error-handling"
import { useEnhancedTheme } from "@/lib/theme/use-enhanced-theme"

interface ControllerDashboardProps {
  username: string
}

// Main dashboard component wrapped with error handling
function ControllerDashboardContent({ username }: ControllerDashboardProps) {
  // Enhanced theme
  const { getStatusClass, getCardClass, getBadgeClass, getButtonClass } = useEnhancedTheme()

  // Notifications
  const showSuccess = useSuccessNotification()
  const showError = useErrorNotification()

  // Loading state
  const [isLoading, setIsLoading] = useState(true)

  // Existing state
  const [activeOrders] = useState([
    {
      id: "ORD-001",
      rider: "John Doe",
      status: "in_transit",
      customer: "Jane Smith",
      address: "123 Main St",
      timeElapsed: "12 min",
      estimatedDelivery: "8 min",
    },
    {
      id: "ORD-002",
      rider: "Mike Johnson",
      status: "collecting",
      customer: "Bob Wilson",
      address: "456 Oak Ave",
      timeElapsed: "3 min",
      estimatedDelivery: "15 min",
    },
    {
      id: "ORD-003",
      rider: "Sarah Lee",
      status: "delivered",
      customer: "Alice Brown",
      address: "789 Pine Rd",
      timeElapsed: "25 min",
      estimatedDelivery: "Completed",
    },
  ])

  const [violations] = useState([
    {
      id: "VIO-001",
      type: "Multi-rider proximity",
      riders: ["John Doe", "Mike Johnson"],
      timestamp: "2024-01-15 14:30",
      status: "pending_review",
    },
    {
      id: "VIO-002",
      type: "Flagged road usage",
      riders: ["Sarah Lee"],
      timestamp: "2024-01-15 13:45",
      status: "approved",
    },
    {
      id: "VIO-003",
      type: "Speed violation",
      riders: ["Tom Wilson"],
      timestamp: "2024-01-15 12:15",
      status: "under_investigation",
    },
    {
      id: "VIO-004",
      type: "Route deviation",
      riders: ["Lisa Chen"],
      timestamp: "2024-01-15 11:30",
      status: "rejected",
    },
  ])

  const [selectedOrder, setSelectedOrder] = useState(null)
  
  // Order creation state
  const [createdOrders, setCreatedOrders] = useState<Order[]>([])
  const [pickupAlerts, setPickupAlerts] = useState<PickupAlert[]>([
    {
      orderId: "ORD-001",
      orderNumber: "ORD-20240115-001",
      riderName: "John Doe",
      timeOverdue: 25,
      orderTitle: "Electronics delivery",
      pickupLocation: "123 Main St, Downtown",
      assignedAt: new Date(Date.now() - 45 * 60 * 1000) // 45 minutes ago
    },
    {
      orderId: "ORD-004",
      orderNumber: "ORD-20240115-004",
      riderName: "Mike Johnson",
      timeOverdue: 15,
      orderTitle: "Grocery delivery",
      pickupLocation: "456 Oak Ave, Midtown",
      assignedAt: new Date(Date.now() - 35 * 60 * 1000) // 35 minutes ago
    }
  ])
  const [riderRecommendations, setRiderRecommendations] = useState<RiderRecommendation[]>([])
  const [activeTab, setActiveTab] = useState("tracking")
  const [showMobileSidebar, setShowMobileSidebar] = useState(false)
  const [liveOrders, setLiveOrders] = useState([
    {
      id: "ORD-001",
      orderNumber: "ORD-20240115-001",
      rider: "John Doe",
      riderId: "rider-1",
      customer: "Jane Smith",
      address: "123 Main St, Downtown",
      status: "in_transit",
      estimatedTime: "8 mins",
      distance: "2.3 km",
      location: { lat: -26.2041, lng: 28.0473 },
      parcels: 2,
      priority: "normal",
    },
    {
      id: "ORD-002",
      orderNumber: "ORD-20240115-002",
      rider: "Mike Johnson",
      riderId: "rider-2",
      customer: "Bob Wilson",
      address: "456 Oak Ave, Midtown",
      status: "collecting",
      estimatedTime: "12 mins",
      distance: "1.8 km",
      location: { lat: -26.1951, lng: 28.0574 },
      parcels: 1,
      priority: "urgent",
    },
    {
      id: "ORD-003",
      orderNumber: "ORD-20240115-003",
      rider: "Sarah Lee",
      riderId: "rider-3",
      customer: "Alice Brown",
      address: "789 Pine St, Uptown",
      status: "delivered",
      estimatedTime: "Completed",
      distance: "3.1 km",
      location: { lat: -26.1841, lng: 28.0675 },
      parcels: 3,
      priority: "normal",
    },
  ])

  // Simulate real-time location updates
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveOrders((prev) =>
        prev.map((order) => {
          if (order.status === "in_transit") {
            // Simulate movement by slightly adjusting coordinates
            const newLat = order.location.lat + (Math.random() - 0.5) * 0.001
            const newLng = order.location.lng + (Math.random() - 0.5) * 0.001
            return {
              ...order,
              location: { lat: newLat, lng: newLng },
            }
          }
          return order
        }),
      )
    }, 5000) // Update every 5 seconds

    return () => clearInterval(interval)
  }, [])

  // Set loading complete after initial data load
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 1000)

    return () => clearTimeout(timer)
  }, [])

  // Simulate pickup alerts updates
  useEffect(() => {
    const interval = setInterval(() => {
      setPickupAlerts(prev => 
        prev.map(alert => ({
          ...alert,
          timeOverdue: Math.floor((Date.now() - alert.assignedAt.getTime()) / (1000 * 60)) - 20 // 20 min expected pickup time
        })).filter(alert => alert.timeOverdue > 0)
      )
    }, 60000) // Update every minute

    return () => clearInterval(interval)
  }, [])

  // Enhanced mobile sidebar management with keyboard support
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showMobileSidebar) {
        setShowMobileSidebar(false)
      }
    }

    const handleOrientationChange = () => {
      // Close mobile sidebar on orientation change to prevent layout issues
      if (showMobileSidebar) {
        setShowMobileSidebar(false)
      }
    }

    const handleResize = () => {
      // Close mobile sidebar when screen becomes large enough for desktop layout
      if (window.innerWidth >= 1024 && showMobileSidebar) {
        setShowMobileSidebar(false)
      }
    }

    // Add event listeners
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('orientationchange', handleOrientationChange)
    window.addEventListener('resize', handleResize)

    // Prevent body scroll when mobile sidebar is open
    if (showMobileSidebar) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('orientationchange', handleOrientationChange)
      window.removeEventListener('resize', handleResize)
      document.body.style.overflow = 'unset'
    }
  }, [showMobileSidebar])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "collecting":
        return getStatusClass("collecting")
      case "in_transit":
        return getStatusClass("inTransit")
      case "delivered":
        return getStatusClass("delivered")
      case "cancelled":
        return getStatusClass("cancelled")
      case "pending":
        return getStatusClass("pending")
      default:
        return getStatusClass("pending")
    }
  }

  // Handle order creation
  const handleOrderCreated = (order: Order) => {
    try {
      setCreatedOrders(prev => [order, ...prev])
      setActiveTab("orders") // Switch to orders tab to show the new order
      
      showSuccess(
        'Order Created Successfully',
        `Order ${order.orderNumber} has been created and is now being processed.`
      )
    } catch (error) {
      showError(
        'Failed to Process Order',
        'The order was created but there was an issue updating the dashboard. Please refresh the page.'
      )
    }
  }

  // Handle order creation cancel
  const handleOrderCreationCancel = () => {
    setActiveTab("tracking") // Switch back to tracking tab
  }

  // Handle pickup alert actions
  const handlePickupAlertAction = async (orderId: string, action: 'reassign' | 'contact' | 'dismiss') => {
    try {
      switch (action) {
        case 'reassign':
          // Remove from alerts and simulate reassignment
          setPickupAlerts(prev => prev.filter(alert => alert.orderId !== orderId))
          // In real implementation, this would call the reassignment API
          showSuccess('Order Reassigned', 'The order has been unassigned and will be reassigned to another rider.')
          break
        case 'contact':
          // In real implementation, this would initiate contact with the rider
          console.log(`Contacting rider for order ${orderId}`)
          showSuccess('Rider Contacted', 'Contact has been initiated with the rider.')
          break
        case 'dismiss':
          // Remove from alerts
          setPickupAlerts(prev => prev.filter(alert => alert.orderId !== orderId))
          showSuccess('Alert Dismissed', 'The pickup alert has been dismissed.')
          break
      }
    } catch (error) {
      showError(
        'Action Failed',
        `Failed to ${action} the order. Please try again or contact support.`
      )
    }
  }

  // Show loading screen during initialization
  if (isLoading) {
    return (
      <PageLoading 
        title="Loading Controller Dashboard"
        message="Initializing order management system..."
      />
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="velvoro-header sticky top-0 z-40 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/20 border border-primary/30">
                <Star className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Velvoro Controller</h1>
                <p className="text-sm text-muted-foreground">Welcome back, {username}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">

          </div>
        </div>
      </div>

      <div className="px-6 py-6 space-y-8">
        {/* Stats Grid - Enhanced responsive behavior */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          <Card className={`${getCardClass('elevated')} stats-card-mobile`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Active Orders</CardTitle>
              <div className={`p-1.5 sm:p-2 rounded-lg ${getBadgeClass('primary')}`}>
                <Package className="h-3 w-3 sm:h-4 sm:w-4 text-current" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-foreground mb-1">{23 + createdOrders.length}</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">
                <span className="text-yellow-400">8 collecting</span>, <span className="text-blue-400">{15 + createdOrders.length} in transit</span>
              </p>
            </CardContent>
          </Card>

          <Card className={`${getCardClass('elevated')} stats-card-mobile`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Online Riders</CardTitle>
              <div className={`p-1.5 sm:p-2 rounded-lg ${getBadgeClass('success')}`}>
                <Users className="h-3 w-3 sm:h-4 sm:w-4 text-current" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-foreground mb-1">18</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">
                Out of <span className="text-foreground font-medium">25</span> scheduled
              </p>
            </CardContent>
          </Card>

          <Card className={`${getCardClass('elevated')} stats-card-mobile`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Avg Response Time</CardTitle>
              <div className={`p-1.5 sm:p-2 rounded-lg ${getBadgeClass('primary')}`}>
                <Clock className="h-3 w-3 sm:h-4 sm:w-4 text-current" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-green-400 mb-1">2.3 min</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">
                Target: <span className="text-foreground">3 min</span>
              </p>
            </CardContent>
          </Card>

          <Card className={`${getCardClass('elevated')} stats-card-mobile`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Pickup Alerts</CardTitle>
              <div className={`p-1.5 sm:p-2 rounded-lg ${getBadgeClass('danger')}`}>
                <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 text-current" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-red-400 mb-1">{pickupAlerts.length}</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">
                <span className="text-red-400 font-medium">{pickupAlerts.filter(a => a.timeOverdue >= 30).length} critical</span>
              </p>
            </CardContent>
          </Card>
        </div>  
      {/* Navigation Tabs - Full Width Enhanced */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="w-full">
            <TabsList className="w-full grid grid-cols-7 h-auto p-1 bg-card/50 backdrop-blur-sm border border-border rounded-xl">
              <TabsTrigger 
                value="tracking" 
                className="nav-tab-enhanced focus-ring-enhanced"
                aria-label="Live Tracking"
              >
                <MapPin className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Live Tracking</span>
                <span className="nav-tab-text-mobile">Track</span>
              </TabsTrigger>
              <TabsTrigger 
                value="orders" 
                className="nav-tab-enhanced focus-ring-enhanced"
                aria-label="Orders Management"
              >
                <Package className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Orders</span>
                <span className="nav-tab-text-mobile">Orders</span>
              </TabsTrigger>
              <TabsTrigger 
                value="create-order" 
                className="nav-tab-enhanced focus-ring-enhanced"
                aria-label="Create New Order"
              >
                <Plus className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Create</span>
                <span className="nav-tab-text-mobile">New</span>
              </TabsTrigger>
              <TabsTrigger 
                value="riders" 
                className="nav-tab-enhanced focus-ring-enhanced"
                aria-label="Riders Management"
              >
                <Users className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Riders</span>
                <span className="nav-tab-text-mobile">Riders</span>
              </TabsTrigger>
              <TabsTrigger 
                value="violations" 
                className="nav-tab-enhanced focus-ring-enhanced"
                aria-label="Violations and Issues"
              >
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Violations</span>
                <span className="nav-tab-text-mobile">Issues</span>
              </TabsTrigger>
              <TabsTrigger 
                value="reports" 
                className="nav-tab-enhanced focus-ring-enhanced"
                aria-label="Reports and Analytics"
              >
                <Star className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Reports</span>
                <span className="nav-tab-text-mobile">Reports</span>
              </TabsTrigger>
              <TabsTrigger 
                value="action-logs" 
                className="nav-tab-enhanced focus-ring-enhanced"
                aria-label="Action Logs"
              >
                <Clock className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Logs</span>
                <span className="nav-tab-text-mobile">Logs</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="tracking" className="space-y-6">
            {/* Scroll-free Live Tracking Layout - CSS Grid with precise dimensions */}
            <div className="live-tracking-container h-[calc(100vh-320px)] overflow-hidden grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 min-h-[500px]">
              {/* Live Map Container - Fixed dimensions, no overflow */}
              <div className="live-tracking-map h-full w-full overflow-hidden">
                <Card className={`${getCardClass('elevated')} h-full flex flex-col`}>
                  <CardHeader className="pb-4 flex-shrink-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${getBadgeClass('primary')}`}>
                          <MapPin className="h-5 w-5 text-current" />
                        </div>
                        <div>
                          <CardTitle className="text-lg text-foreground">Live Order Tracking</CardTitle>
                          <CardDescription className="text-muted-foreground hidden sm:block">
                            Real-time rider locations and order status monitoring
                          </CardDescription>
                        </div>
                      </div>
                      {/* Mobile sidebar toggle button - moved to header for better UX */}
                      <div className="lg:hidden">
                        <Button
                          onClick={() => setShowMobileSidebar(!showMobileSidebar)}
                          className="mobile-action-button"
                          variant="outline"
                          size="sm"
                          aria-label="Toggle order management panel"
                        >
                          <Package className="h-4 w-4" />
                          {pickupAlerts.length > 0 && (
                            <Badge variant="destructive" className="ml-1 text-xs px-1">
                              {pickupAlerts.length}
                            </Badge>
                          )}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 p-0 overflow-hidden">
                    <div className="h-full w-full overflow-hidden">
                      <LiveOrderMap orders={liveOrders} selectedOrder={selectedOrder} onOrderSelect={setSelectedOrder} />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Sidebar with Orders and Alerts - Fixed width, hidden scrollbars */}
              <div className="live-tracking-sidebar h-full w-full lg:w-[400px] space-y-4 live-tracking-sidebar-hidden-scroll">
                {/* Mobile overlay sidebar with improved accessibility */}
                <div className={`lg:hidden sidebar-overlay ${
                  showMobileSidebar ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                }`}>
                  <div 
                    className="absolute inset-0 bg-black/50 backdrop-blur-sm" 
                    onClick={() => setShowMobileSidebar(false)}
                    aria-label="Close sidebar"
                  />
                  <div className={`sidebar-panel ${showMobileSidebar ? 'open' : ''}`}>
                    <div className="p-4 border-b flex justify-between items-center">
                      <h3 className="font-semibold text-foreground">Order Management</h3>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setShowMobileSidebar(false)}
                        className="mobile-action-button"
                        aria-label="Close order management panel"
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="p-4 space-y-4 mobile-sidebar-hidden-scroll">
                      {/* Pickup Monitoring Widget */}
                      <PickupMonitoringWidget
                        alerts={pickupAlerts}
                        onAlertAction={handlePickupAlertAction}
                      />
                      
                      {/* Active Orders List */}
                      <Card className={getCardClass('elevated')}>
                        <CardHeader className="pb-3">
                          <div className="flex items-center gap-2">
                            <div className={`p-1.5 rounded-md ${getBadgeClass('success')}`}>
                              <Package className="h-4 w-4 text-current" />
                            </div>
                            <div>
                              <CardTitle className="text-base text-foreground">Active Orders</CardTitle>
                              <CardDescription className="text-xs text-muted-foreground">Click to track</CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-2 active-orders-hidden-scroll">
                          {liveOrders.map((order) => (
                            <div
                              key={order.id}
                              className={`order-item-clickable p-3 border rounded-md cursor-pointer transition-all duration-200 ${
                                selectedOrder?.id === order.id 
                                  ? "border-primary bg-primary/10 shadow-sm" 
                                  : "border-border hover:border-primary/50 hover:bg-accent/50"
                              }`}
                              onClick={() => {
                                setSelectedOrder(order)
                                setShowMobileSidebar(false) // Close mobile sidebar when order is selected
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  setSelectedOrder(order)
                                  setShowMobileSidebar(false)
                                }
                              }}
                              tabIndex={0}
                              role="button"
                              aria-label={`Select order ${order.orderNumber} for ${order.customer}`}
                            >
                              <div className="flex justify-between items-start mb-1">
                                <div className="font-medium text-xs text-foreground">{order.orderNumber}</div>
                                <Badge
                                  variant={order.priority === "urgent" ? "destructive" : "default"}
                                  className="text-xs px-1 py-0"
                                >
                                  {order.priority}
                                </Badge>
                              </div>

                              <div className="space-y-0.5 text-xs">
                                <div className="flex items-center gap-1 text-muted-foreground">
                                  <Users className="h-3 w-3" />
                                  <span className="truncate">{order.rider}</span>
                                </div>
                                <div className="flex items-center gap-1 text-muted-foreground">
                                  <MapPin className="h-3 w-3" />
                                  <span className="truncate">{order.customer}</span>
                                </div>
                              </div>

                              <div className="flex justify-between items-center mt-1">
                                <Badge variant="outline" className={`text-xs ${getStatusColor(order.status)}`}>
                                  {order.status.replace("_", " ")}
                                </Badge>
                                <div className="text-xs text-muted-foreground">{order.estimatedTime}</div>
                              </div>
                            </div>
                          ))}
                        </CardContent>
                      </Card>

                      {/* Selected Order Details */}
                      {selectedOrder && (
                        <Card className={getCardClass('elevated')}>
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base text-foreground">Order Details</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div>
                              <Label className="text-xs font-medium text-muted-foreground">Order Number</Label>
                              <div className="text-sm text-foreground">{selectedOrder.orderNumber}</div>
                            </div>

                            <div>
                              <Label className="text-xs font-medium text-muted-foreground">Rider</Label>
                              <div className="text-sm text-foreground">{selectedOrder.rider}</div>
                            </div>

                            <div>
                              <Label className="text-xs font-medium text-muted-foreground">Customer</Label>
                              <div className="text-sm text-foreground">{selectedOrder.customer}</div>
                            </div>

                            <div>
                              <Label className="text-xs font-medium text-muted-foreground">Status</Label>
                              <div>
                                <Badge className={getStatusColor(selectedOrder.status)}>
                                  {selectedOrder.status.replace("_", " ")}
                                </Badge>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <Label className="text-xs font-medium text-muted-foreground">ETA</Label>
                                <div className="text-sm text-foreground">{selectedOrder.estimatedTime}</div>
                              </div>
                              <div>
                                <Label className="text-xs font-medium text-muted-foreground">Distance</Label>
                                <div className="text-sm text-foreground">{selectedOrder.distance}</div>
                              </div>
                            </div>

                            <div className="pt-2 space-y-2">
                              <Button size="sm" className={`${getButtonClass('primary')} w-full text-xs`}>
                                Contact Rider
                              </Button>
                              <Button size="sm" className={`${getButtonClass('secondary')} w-full text-xs`}>
                                Reassign Order
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* Desktop sidebar content - Reorganized for optimal information hierarchy */}
                <div className="hidden lg:block space-y-4">
                  {/* PRIORITY LEVEL 1: Critical Alerts - Always visible when present */}
                  {pickupAlerts.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 px-2 py-1 bg-red-500/10 rounded-md border border-red-500/20">
                        <AlertTriangle className="h-4 w-4 text-red-400" />
                        <h3 className="text-sm font-semibold text-red-400">Critical Alerts</h3>
                        <Badge variant="destructive" className="text-xs ml-auto">
                          {pickupAlerts.length}
                        </Badge>
                      </div>
                      <PickupMonitoringWidget
                        alerts={pickupAlerts}
                        onAlertAction={handlePickupAlertAction}
                        className="compact-widget"
                      />
                    </div>
                  )}
                  
                  {/* PRIORITY LEVEL 2: Active Orders Overview - Primary operational view */}
                  <div className="space-y-3">
                    {/* Section Header with Status Summary */}
                    <div className="bg-card/30 rounded-lg p-3 border border-border/50">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-green-400" />
                          <h3 className="text-sm font-semibold text-foreground">Active Orders</h3>
                          <Badge variant="outline" className="text-xs">
                            {liveOrders.filter(o => o.status !== "delivered").length} active
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground">Click to track</div>
                      </div>
                      
                      {/* Compact Status Grid - Enhanced visual hierarchy */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-md p-2 text-center">
                          <div className="text-xs font-medium text-yellow-400 mb-1">Collecting</div>
                          <div className="text-lg font-bold text-foreground">
                            {liveOrders.filter(o => o.status === "collecting").length}
                          </div>
                        </div>
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-md p-2 text-center">
                          <div className="text-xs font-medium text-blue-400 mb-1">In Transit</div>
                          <div className="text-lg font-bold text-foreground">
                            {liveOrders.filter(o => o.status === "in_transit").length}
                          </div>
                        </div>
                        <div className="bg-green-500/10 border border-green-500/20 rounded-md p-2 text-center">
                          <div className="text-xs font-medium text-green-400 mb-1">Delivered</div>
                          <div className="text-lg font-bold text-foreground">
                            {liveOrders.filter(o => o.status === "delivered").length}
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Orders List - Enhanced styling with better contrast */}
                    <Card className={`${getCardClass('elevated')} bg-card/80 backdrop-blur-sm`}>
                      <CardHeader className="pb-2 px-3 pt-3">
                        <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                          <Package className="h-4 w-4 text-primary" />
                          Active Orders
                          <Badge variant="outline" className="text-xs ml-auto">
                            {liveOrders.filter(o => o.status !== "delivered").length}
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-3 pt-0">
                        <div className="space-y-2 max-h-80 scrollbar-hidden overflow-y-auto">
                          {liveOrders
                            .sort((a, b) => {
                              // Sort by priority (urgent first), then by status (active first)
                              if (a.priority === "urgent" && b.priority !== "urgent") return -1;
                              if (b.priority === "urgent" && a.priority !== "urgent") return 1;
                              if (a.status === "delivered" && b.status !== "delivered") return 1;
                              if (b.status === "delivered" && a.status !== "delivered") return -1;
                              return 0;
                            })
                            .map((order) => (
                            <div
                              key={order.id}
                              className={`order-item-clickable p-3 rounded-lg cursor-pointer transition-all duration-200 focus-ring-enhanced ${
                                selectedOrder?.id === order.id 
                                  ? "bg-primary/15 border-2 border-primary shadow-md ring-2 ring-primary/20" 
                                  : "bg-card/60 border border-border/50 hover:border-primary/40 hover:bg-primary/5 hover:shadow-sm"
                              }`}
                              onClick={() => setSelectedOrder(order)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  setSelectedOrder(order)
                                }
                              }}
                              tabIndex={0}
                              role="button"
                              aria-label={`Select order ${order.orderNumber} for ${order.customer}`}
                            >
                              {/* Header with Order Number and Priority */}
                              <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-2">
                                  <div className="font-semibold text-sm text-foreground">{order.orderNumber}</div>
                                  {order.priority === "urgent" && (
                                    <div className="flex items-center gap-1 px-1.5 py-0.5 bg-red-500/20 border border-red-500/30 rounded text-red-400">
                                      <AlertTriangle className="h-3 w-3" />
                                      <span className="text-xs font-medium">URGENT</span>
                                    </div>
                                  )}
                                </div>
                                <Badge 
                                  variant="outline" 
                                  className={`text-xs font-medium ${getStatusColor(order.status)}`}
                                >
                                  {order.status.replace("_", " ").toUpperCase()}
                                </Badge>
                              </div>

                              {/* Rider Information */}
                              <div className="flex items-center gap-2 mb-2">
                                <div className="flex items-center gap-1.5 text-sm">
                                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                                  <span className="font-medium text-foreground">{order.rider}</span>
                                </div>
                                <div className="text-sm font-semibold text-primary ml-auto">
                                  {order.estimatedTime}
                                </div>
                              </div>
                              
                              {/* Customer and Location */}
                              <div className="flex items-center gap-1.5 text-xs">
                                <MapPin className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                                <span className="text-muted-foreground truncate">
                                  <span className="font-medium text-foreground">{order.customer}</span> • {order.address}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* PRIORITY LEVEL 3: Selected Order Details - Contextual information */}
                  {selectedOrder && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 px-2 py-1 bg-blue-500/10 rounded-md border border-blue-500/20">
                        <Clock className="h-4 w-4 text-blue-400" />
                        <h3 className="text-sm font-semibold text-blue-400">Order Details</h3>
                      </div>
                      
                      <Card className={getCardClass('elevated')}>
                        <CardContent className="p-3 space-y-3">
                          {/* Order Identity - Prominent display */}
                          <div className="pb-2 border-b border-border/30">
                            <div className="flex items-center justify-between mb-1">
                              <div className="text-base font-semibold text-foreground">
                                {selectedOrder.orderNumber}
                              </div>
                              {selectedOrder.priority === "urgent" && (
                                <Badge variant="destructive" className="text-xs">
                                  URGENT
                                </Badge>
                              )}
                            </div>
                            <Badge className={`${getStatusColor(selectedOrder.status)} text-xs`}>
                              {selectedOrder.status.replace("_", " ")}
                            </Badge>
                          </div>

                          {/* Key Metrics - Grid layout for quick scanning */}
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="bg-card/50 rounded p-2 border border-border/30">
                              <div className="text-muted-foreground font-medium mb-1">ETA</div>
                              <div className="text-sm font-semibold text-foreground">{selectedOrder.estimatedTime}</div>
                            </div>
                            <div className="bg-card/50 rounded p-2 border border-border/30">
                              <div className="text-muted-foreground font-medium mb-1">Distance</div>
                              <div className="text-sm font-semibold text-foreground">{selectedOrder.distance}</div>
                            </div>
                            <div className="bg-card/50 rounded p-2 border border-border/30">
                              <div className="text-muted-foreground font-medium mb-1">Parcels</div>
                              <div className="text-sm font-semibold text-foreground">{selectedOrder.parcels}</div>
                            </div>
                            <div className="bg-card/50 rounded p-2 border border-border/30">
                              <div className="text-muted-foreground font-medium mb-1">Priority</div>
                              <div className="text-sm font-semibold text-foreground capitalize">{selectedOrder.priority}</div>
                            </div>
                          </div>

                          {/* Rider Information */}
                          <div className="bg-green-500/10 border border-green-500/20 rounded p-2">
                            <div className="text-xs font-medium text-green-400 mb-1">Assigned Rider</div>
                            <div className="text-sm font-semibold text-foreground">{selectedOrder.rider}</div>
                          </div>

                          {/* Customer Information */}
                          <div className="bg-blue-500/10 border border-blue-500/20 rounded p-2">
                            <div className="text-xs font-medium text-blue-400 mb-1">Customer</div>
                            <div className="text-sm font-semibold text-foreground">{selectedOrder.customer}</div>
                            <div className="text-xs text-muted-foreground mt-1">{selectedOrder.address}</div>
                          </div>

                          {/* Action Buttons - Streamlined for quick access */}
                          <div className="pt-2 border-t border-border/30 space-y-1.5">
                            <Button size="sm" className={`${getButtonClass('primary')} w-full h-8 text-xs`}>
                              <Phone className="h-3 w-3 mr-1.5" />
                              Contact Rider
                            </Button>
                            <Button size="sm" className={`${getButtonClass('secondary')} w-full h-8 text-xs`}>
                              <RotateCcw className="h-3 w-3 mr-1.5" />
                              Reassign Order
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>    
      <TabsContent value="orders" className="space-y-4">
            <Card className={getCardClass('primary')}>
              <CardHeader>
                <CardTitle>Active Orders Monitoring</CardTitle>
                <CardDescription>Real-time tracking of all delivery orders</CardDescription>
              </CardHeader>
              <CardContent>
                <Table className="table-enhanced">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order ID</TableHead>
                      <TableHead>Rider</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Time Elapsed</TableHead>
                      <TableHead>ETA</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeOrders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">{order.id}</TableCell>
                        <TableCell>{order.rider}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(order.status)}>{order.status.replace("_", " ")}</Badge>
                        </TableCell>
                        <TableCell>{order.customer}</TableCell>
                        <TableCell>{order.timeElapsed}</TableCell>
                        <TableCell>{order.estimatedDelivery}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button size="sm" className={getButtonClass('ghost')}>
                              <MapPin className="w-3 h-3" />
                            </Button>
                            <Button size="sm" className={getButtonClass('secondary')}>
                              Reassign
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="create-order" className="space-y-6">
            {/* Multi-Column Order Creation Layout */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              {/* Main Order Creation Form - Takes 2 columns */}
              <div className="xl:col-span-2">
                <Card className={`${getCardClass('elevated')} overflow-hidden`}>
                  <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5 border-b border-border">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${getBadgeClass('primary')}`}>
                        <Plus className="h-5 w-5 text-current" />
                      </div>
                      <div>
                        <CardTitle className="text-xl text-foreground">Create New Order</CardTitle>
                        <CardDescription className="text-muted-foreground">
                          Complete the order details step by step
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    <OrderCreationForm
                      onOrderCreated={handleOrderCreated}
                      onCancel={handleOrderCreationCancel}
                    />
                  </CardContent>
                </Card>
              </div>
              
              {/* Sidebar - Takes 1 column */}
              <div className="space-y-6">
                {/* Rider Recommendations Panel */}
                {riderRecommendations.length > 0 && (
                  <Card className={getCardClass('elevated')}>
                    <CardHeader>
                      <CardTitle className="text-lg text-foreground">Recommended Riders</CardTitle>
                      <CardDescription className="text-muted-foreground">
                        Select the best rider for this order
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <RiderRecommendationPanel
                        recommendations={riderRecommendations}
                        onRiderSelect={(riderId) => {
                          console.log('Rider selected:', riderId)
                        }}
                      />
                    </CardContent>
                  </Card>
                )}
                
                {/* Quick Stats */}
                <Card className={getCardClass('elevated')}>
                  <CardHeader>
                    <CardTitle className="text-lg text-foreground">Quick Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-primary/10 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Package className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium">Active Orders</span>
                      </div>
                      <span className="text-lg font-bold text-primary">{23 + createdOrders.length}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-green-500/10 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-green-400" />
                        <span className="text-sm font-medium">Available Riders</span>
                      </div>
                      <span className="text-lg font-bold text-green-400">18</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-blue-500/10 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-blue-400" />
                        <span className="text-sm font-medium">Avg Response</span>
                      </div>
                      <span className="text-lg font-bold text-blue-400">2.3 min</span>
                    </div>
                  </CardContent>
                </Card>
                
                {/* Recent Orders */}
                <Card className={getCardClass('elevated')}>
                  <CardHeader>
                    <CardTitle className="text-lg text-foreground">Recent Orders</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {createdOrders.slice(0, 3).map((order) => (
                        <div key={order.id} className="p-3 bg-card/50 rounded-lg border border-border/50">
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-medium text-sm">{order.orderNumber}</span>
                            <Badge variant="outline" className="text-xs">
                              {order.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{order.title}</p>
                        </div>
                      ))}
                      {createdOrders.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          No recent orders
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="riders" className="space-y-4">
            <Card className={getCardClass('elevated')}>
              <CardHeader>
                <CardTitle className="text-foreground">Rider Status Overview</CardTitle>
                <CardDescription className="text-muted-foreground">Current location and status of all riders</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { name: "John Doe", status: "active", location: "En route to customer", lastUpdate: 2, orders: 3 },
                    { name: "Mike Johnson", status: "active", location: "At pickup location", lastUpdate: 1, orders: 2 },
                    { name: "Sarah Lee", status: "active", location: "Delivering order", lastUpdate: 3, orders: 1 },
                    { name: "Tom Wilson", status: "available", location: "Main Store", lastUpdate: 5, orders: 0 },
                    { name: "Lisa Chen", status: "offline", location: "Unknown", lastUpdate: 45, orders: 0 }
                  ].map((rider) => {
                    const getStatusColor = (status: string) => {
                      switch (status) {
                        case "active":
                          return "bg-green-500/20 text-green-400 border-green-500/30"
                        case "available":
                          return "bg-blue-500/20 text-blue-400 border-blue-500/30"
                        case "offline":
                          return "bg-gray-500/20 text-gray-400 border-gray-500/30"
                        default:
                          return "bg-gray-500/20 text-gray-400 border-gray-500/30"
                      }
                    }

                    return (
                      <div key={rider.name} className={`p-4 rounded-lg border ${getCardClass('elevated')}`}>
                        <div className="flex justify-between items-start mb-3">
                          <h3 className="font-semibold text-foreground">{rider.name}</h3>
                          <Badge className={`text-xs font-medium ${getStatusColor(rider.status)}`}>
                            {rider.status.toUpperCase()}
                          </Badge>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">{rider.location}</p>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                              Last update: {rider.lastUpdate} min ago
                            </p>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Package className="h-3 w-3 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                              Active orders: {rider.orders}
                            </p>
                          </div>
                        </div>
                        
                        {rider.status === "active" && (
                          <div className="mt-3 pt-3 border-t border-border/50">
                            <Button size="sm" variant="outline" className="w-full text-xs">
                              <Phone className="h-3 w-3 mr-1" />
                              Contact Rider
                            </Button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="violations" className="space-y-4">
            <Card className={getCardClass('elevated')}>
              <CardHeader>
                <CardTitle className="text-foreground">Violation Reports</CardTitle>
                <CardDescription className="text-muted-foreground">Review and manage rider violations</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-foreground">Violation ID</TableHead>
                      <TableHead className="text-foreground">Type</TableHead>
                      <TableHead className="text-foreground">Rider(s)</TableHead>
                      <TableHead className="text-foreground">Timestamp</TableHead>
                      <TableHead className="text-foreground">Status</TableHead>
                      <TableHead className="text-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {violations.map((violation) => {
                      const getViolationStatusColor = (status: string) => {
                        switch (status) {
                          case "approved":
                            return "bg-green-500/20 text-green-400 border-green-500/30"
                          case "pending_review":
                            return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
                          case "rejected":
                            return "bg-red-500/20 text-red-400 border-red-500/30"
                          case "under_investigation":
                            return "bg-blue-500/20 text-blue-400 border-blue-500/30"
                          default:
                            return "bg-gray-500/20 text-gray-400 border-gray-500/30"
                        }
                      }

                      return (
                        <TableRow key={violation.id} className="hover:bg-accent/50">
                          <TableCell className="font-medium text-foreground">{violation.id}</TableCell>
                          <TableCell className="text-foreground">{violation.type}</TableCell>
                          <TableCell className="text-foreground">{violation.riders.join(", ")}</TableCell>
                          <TableCell className="text-muted-foreground">{violation.timestamp}</TableCell>
                          <TableCell>
                            <Badge className={`text-xs font-medium ${getViolationStatusColor(violation.status)}`}>
                              {violation.status.replace("_", " ").toUpperCase()}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {violation.status === "pending_review" && (
                                <>
                                  <Button size="sm" variant="outline" className="text-xs">
                                    <CheckCircle className="h-3 w-3 mr-1" />
                                    Approve
                                  </Button>
                                  <Button size="sm" variant="outline" className="text-xs">
                                    <XCircle className="h-3 w-3 mr-1" />
                                    Reject
                                  </Button>
                                </>
                              )}
                              <Button size="sm" variant="outline" className="text-xs">
                                Review
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Performance Reports</CardTitle>
                <CardDescription>Analytics and insights for delivery operations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-medium mb-2">Daily Summary</h3>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span>Orders Completed:</span>
                        <span className="font-medium">47</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Average Delivery Time:</span>
                        <span className="font-medium">23 min</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Success Rate:</span>
                        <span className="font-medium text-green-600">94.2%</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-medium mb-2">Top Performers</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>1. John Doe</span>
                        <span className="font-medium">12 orders</span>
                      </div>
                      <div className="flex justify-between">
                        <span>2. Sarah Lee</span>
                        <span className="font-medium">11 orders</span>
                      </div>
                      <div className="flex justify-between">
                        <span>3. Mike Johnson</span>
                        <span className="font-medium">9 orders</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-medium mb-2">Issues</h3>
                    <div className="space-y-1 text-sm">
                      <div className="flex justify-between">
                        <span>Delayed Orders:</span>
                        <span className="font-medium text-yellow-600">3</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Customer Complaints:</span>
                        <span className="font-medium text-red-600">1</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Route Violations:</span>
                        <span className="font-medium text-blue-600">2</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="action-logs" className="space-y-6">
            <Card className="velvoro-card-elevated">
              <CardHeader className="pb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-500/20 border border-purple-500/30">
                    <Clock className="h-5 w-5 text-purple-400" />
                  </div>
                  <div>
                    <CardTitle className="text-xl text-foreground">Action Logs & Audit Trail</CardTitle>
                    <CardDescription className="text-muted-foreground">
                      View all system actions and maintain audit trails for compliance and monitoring
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="border-t border-border">
                  <ActionLogViewer 
                    className="border-0 shadow-none bg-transparent"
                    showFilters={true}
                    maxHeight="600px"
                    initialFilters={{
                      resourceType: 'order', // Focus on order-related actions for controllers
                      limit: 25
                    }}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

// Main export with error boundary and notification provider
export default function ControllerDashboard({ username }: ControllerDashboardProps) {
  const handleError = useErrorBoundaryHandler()

  return (
    <ErrorBoundary 
      onError={handleError}
      showErrorDetails={process.env.NODE_ENV === 'development'}
    >
      <NotificationProvider>
        <ControllerDashboardContent username={username} />
      </NotificationProvider>
    </ErrorBoundary>
  )
}