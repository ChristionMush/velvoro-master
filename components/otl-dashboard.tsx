"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Users, Clock, TrendingUp, Ban, MapPin, Navigation, Eye, Star, Package, AlertTriangle, XCircle } from "lucide-react"
import LiveOrderMap from "@/components/live-order-map"

interface OTLDashboardProps {
  username: string
}

export default function OTLDashboard({ username }: OTLDashboardProps) {
  const [stores] = useState([
    { id: "store-1", name: "Main Branch", riders: 8, performance: 95, status: "active" },
    { id: "store-2", name: "North Branch", riders: 6, performance: 87, status: "active" },
    { id: "store-3", name: "South Branch", riders: 5, performance: 92, status: "active" },
  ])

  const [pendingRequests] = useState([
    {
      id: "REQ-001",
      rider: "John Doe",
      type: "Early Logout",
      reason: "Family emergency",
      timestamp: "2024-01-15 14:30",
      status: "pending",
    },
    {
      id: "REQ-002",
      rider: "Sarah Lee",
      type: "Shift Replacement",
      reason: "Medical appointment",
      timestamp: "2024-01-15 13:45",
      status: "pending",
    },
  ])

  const [flaggedRoads] = useState([
    { id: "road-1", name: "Main Street (Block 5-7)", reason: "Construction", status: "blocked" },
    { id: "road-2", name: "Oak Avenue", reason: "Accident", status: "blocked" },
  ])

  const [activeOrders, setActiveOrders] = useState([
    {
      id: "ORD-001",
      orderNumber: "ORD-20240115-001",
      rider: "John Doe",
      riderId: "rider-1",
      customer: "Alice Johnson",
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
      rider: "Sarah Lee",
      riderId: "rider-2",
      customer: "Bob Smith",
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
      rider: "Mike Johnson",
      riderId: "rider-3",
      customer: "Carol Davis",
      address: "789 Pine St, Uptown",
      status: "delivered",
      estimatedTime: "Completed",
      distance: "3.1 km",
      location: { lat: -26.1841, lng: 28.0675 },
      parcels: 3,
      priority: "normal",
    },
  ])

  const [selectedOrder, setSelectedOrder] = useState(null)
  const [showMobileSidebar, setShowMobileSidebar] = useState(false)

  // Simulate real-time location updates
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveOrders((prev) =>
        prev.map((order) => {
          if (order.status === "in_transit") {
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
    }, 5000)

    return () => clearInterval(interval)
  }, [])

  // Mobile sidebar management
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && showMobileSidebar) {
        setShowMobileSidebar(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    
    if (showMobileSidebar) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [showMobileSidebar])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "collecting":
        return "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
      case "in_transit":
        return "bg-blue-500/20 text-blue-400 border border-blue-500/30"
      case "delivered":
        return "bg-green-500/20 text-green-400 border border-green-500/30"
      case "delayed":
        return "bg-red-500/20 text-red-400 border border-red-500/30"
      default:
        return "bg-gray-500/20 text-gray-400 border border-gray-500/30"
    }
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
                <h1 className="text-xl font-bold text-foreground">Velvoro OTL</h1>
                <p className="text-sm text-muted-foreground">Welcome back, {username}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 py-6 space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          <Card className="velvoro-card-elevated stats-card-mobile">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Active Stores</CardTitle>
              <div className="p-1.5 sm:p-2 rounded-lg bg-primary/20 border border-primary/30">
                <Users className="h-3 w-3 sm:h-4 sm:w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-foreground mb-1">{stores.length}</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">
                <span className="text-foreground font-medium">19</span> total riders
              </p>
            </CardContent>
          </Card>

          <Card className="velvoro-card-elevated stats-card-mobile">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Active Orders</CardTitle>
              <div className="p-1.5 sm:p-2 rounded-lg bg-blue-500/20 border border-blue-500/30">
                <Navigation className="h-3 w-3 sm:h-4 sm:w-4 text-blue-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-foreground mb-1">
                {activeOrders.filter((o) => o.status !== "delivered").length}
              </div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">
                <span className="text-blue-400">{activeOrders.filter((o) => o.status === "in_transit").length} in transit</span>
              </p>
            </CardContent>
          </Card>

          <Card className="velvoro-card-elevated stats-card-mobile">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Avg Performance</CardTitle>
              <div className="p-1.5 sm:p-2 rounded-lg bg-green-500/20 border border-green-500/30">
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-green-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-green-400 mb-1">91%</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">Store OTD rate</p>
            </CardContent>
          </Card>

          <Card className="velvoro-card-elevated stats-card-mobile">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Pending Requests</CardTitle>
              <div className="p-1.5 sm:p-2 rounded-lg bg-yellow-500/20 border border-yellow-500/30">
                <Clock className="h-3 w-3 sm:h-4 sm:w-4 text-yellow-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-yellow-400 mb-1">{pendingRequests.length}</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">Require approval</p>
            </CardContent>
          </Card>
        </div>

        {/* Navigation Tabs - Full Width */}
        <Tabs defaultValue="tracking" className="space-y-6">
          <div className="w-full">
            <TabsList className="w-full grid grid-cols-6 h-auto p-1 bg-card/50 backdrop-blur-sm border border-border rounded-xl">
              <TabsTrigger value="tracking" className="nav-tab-enhanced focus-ring-enhanced">
                <MapPin className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Live Tracking</span>
                <span className="nav-tab-text-mobile">Track</span>
              </TabsTrigger>
              <TabsTrigger value="stores" className="nav-tab-enhanced focus-ring-enhanced">
                <Users className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Store Management</span>
                <span className="nav-tab-text-mobile">Stores</span>
              </TabsTrigger>
              <TabsTrigger value="requests" className="nav-tab-enhanced focus-ring-enhanced">
                <Clock className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Pending Requests</span>
                <span className="nav-tab-text-mobile">Requests</span>
              </TabsTrigger>
              <TabsTrigger value="roads" className="nav-tab-enhanced focus-ring-enhanced">
                <Ban className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Road Management</span>
                <span className="nav-tab-text-mobile">Roads</span>
              </TabsTrigger>
              <TabsTrigger value="riders" className="nav-tab-enhanced focus-ring-enhanced">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Rider Management</span>
                <span className="nav-tab-text-mobile">Riders</span>
              </TabsTrigger>
              <TabsTrigger value="reports" className="nav-tab-enhanced focus-ring-enhanced">
                <TrendingUp className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Performance Reports</span>
                <span className="nav-tab-text-mobile">Reports</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="tracking" className="space-y-6">
            {/* Live Tracking Layout matching Controller */}
            <div className="live-tracking-container h-[calc(100vh-320px)] overflow-hidden grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 min-h-[500px]">
              {/* Live Map Container */}
              <div className="live-tracking-map h-full w-full overflow-hidden">
                <Card className="velvoro-card-elevated h-full flex flex-col">
                  <CardHeader className="pb-4 flex-shrink-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/20 border border-primary/30">
                          <MapPin className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-lg text-foreground">Live Order Tracking</CardTitle>
                          <CardDescription className="text-muted-foreground hidden sm:block">
                            Real-time rider locations and order status monitoring
                          </CardDescription>
                        </div>
                      </div>
                      {/* Mobile sidebar toggle */}
                      <div className="lg:hidden">
                        <Button
                          onClick={() => setShowMobileSidebar(!showMobileSidebar)}
                          className="mobile-action-button"
                          variant="outline"
                          size="sm"
                        >
                          <Package className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 p-0 overflow-hidden">
                    <div className="h-full w-full overflow-hidden">
                      <LiveOrderMap orders={activeOrders} selectedOrder={selectedOrder} onOrderSelect={setSelectedOrder} />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Sidebar with Orders */}
              <div className="live-tracking-sidebar h-full w-full lg:w-[400px] space-y-4 live-tracking-sidebar-hidden-scroll">
                {/* Mobile overlay sidebar */}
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
                      {/* Active Orders List */}
                      <Card className="velvoro-card-elevated bg-card/80 backdrop-blur-sm">
                        <CardHeader className="pb-3">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-md bg-green-500/20 border border-green-500/30">
                              <Package className="h-4 w-4 text-green-400" />
                            </div>
                            <div>
                              <CardTitle className="text-base text-foreground">Active Orders</CardTitle>
                              <CardDescription className="text-xs text-muted-foreground">Click to track</CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-2 active-orders-hidden-scroll">
                          {activeOrders.map((order) => (
                            <div
                              key={order.id}
                              className={`order-item-clickable p-3 border rounded-md cursor-pointer transition-all duration-200 ${
                                selectedOrder?.id === order.id 
                                  ? "border-primary bg-primary/10 shadow-sm" 
                                  : "border-border hover:border-primary/50 hover:bg-accent/50"
                              }`}
                              onClick={() => {
                                setSelectedOrder(order)
                                setShowMobileSidebar(false)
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
                        <Card className="velvoro-card-elevated bg-card/80 backdrop-blur-sm">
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
                              <Button size="sm" className="velvoro-button-primary w-full text-xs">
                                <Eye className="h-4 w-4 mr-2" />
                                View Full Details
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  </div>
                </div>

                {/* Desktop sidebar content - Matching Controller layout */}
                <div className="hidden lg:block space-y-4">
                  {/* Active Orders Overview - Primary operational view */}
                  <div className="space-y-3">
                    {/* Section Header with Status Summary */}
                    <div className="bg-card/30 rounded-lg p-3 border border-border/50">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-green-400" />
                          <h3 className="text-sm font-semibold text-foreground">Active Orders</h3>
                          <Badge variant="outline" className="text-xs">
                            {activeOrders.filter(o => o.status !== "delivered").length} active
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground">Click to track</div>
                      </div>
                      
                      {/* Compact Status Grid - Enhanced visual hierarchy */}
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-md p-2 text-center">
                          <div className="text-xs font-medium text-yellow-400 mb-1">Collecting</div>
                          <div className="text-lg font-bold text-foreground">
                            {activeOrders.filter(o => o.status === "collecting").length}
                          </div>
                        </div>
                        <div className="bg-blue-500/10 border border-blue-500/20 rounded-md p-2 text-center">
                          <div className="text-xs font-medium text-blue-400 mb-1">In Transit</div>
                          <div className="text-lg font-bold text-foreground">
                            {activeOrders.filter(o => o.status === "in_transit").length}
                          </div>
                        </div>
                        <div className="bg-green-500/10 border border-green-500/20 rounded-md p-2 text-center">
                          <div className="text-xs font-medium text-green-400 mb-1">Delivered</div>
                          <div className="text-lg font-bold text-foreground">
                            {activeOrders.filter(o => o.status === "delivered").length}
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Orders List - Enhanced styling with better contrast */}
                    <Card className="velvoro-card-elevated bg-card/80 backdrop-blur-sm">
                      <CardHeader className="pb-2 px-3 pt-3">
                        <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
                          <Package className="h-4 w-4 text-primary" />
                          Active Orders
                          <Badge variant="outline" className="text-xs ml-auto">
                            {activeOrders.filter(o => o.status !== "delivered").length}
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-3 pt-0">
                        <div className="space-y-2 max-h-80 scrollbar-hidden overflow-y-auto">
                          {activeOrders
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

                  {/* Selected Order Details - Contextual information */}
                  {selectedOrder && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 px-2 py-1 bg-blue-500/10 rounded-md border border-blue-500/20">
                        <Clock className="h-4 w-4 text-blue-400" />
                        <h3 className="text-sm font-semibold text-blue-400">Order Details</h3>
                      </div>
                      
                      <Card className="velvoro-card-elevated">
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
                            <Button size="sm" className="velvoro-button-primary w-full h-8 text-xs">
                              <Eye className="h-3 w-3 mr-1.5" />
                              View Full Details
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

          <TabsContent value="stores" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">Store Overview</CardTitle>
                <CardDescription className="text-muted-foreground">Monitor and manage store operations</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-foreground">Store Name</TableHead>
                      <TableHead className="text-foreground">Active Riders</TableHead>
                      <TableHead className="text-foreground">Performance</TableHead>
                      <TableHead className="text-foreground">Status</TableHead>
                      <TableHead className="text-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stores.map((store) => (
                      <TableRow key={store.id}>
                        <TableCell className="font-medium text-foreground">{store.name}</TableCell>
                        <TableCell className="text-foreground">{store.riders}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span
                              className={
                                store.performance >= 90
                                  ? "text-green-400 font-bold"
                                  : store.performance >= 80
                                    ? "text-yellow-400 font-bold"
                                    : "text-red-400 font-bold"
                              }
                            >
                              {store.performance}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">{store.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button size="sm" variant="outline" className="border-border hover:bg-accent">
                              View Details
                            </Button>
                            <Button size="sm" variant="outline" className="border-border hover:bg-accent">
                              Edit Shifts
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">Shift Configuration</CardTitle>
                <CardDescription className="text-muted-foreground">Set store hours and capacity limits</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="store" className="text-foreground">Store</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select store" />
                      </SelectTrigger>
                      <SelectContent>
                        {stores.map((store) => (
                          <SelectItem key={store.id} value={store.id}>
                            {store.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="capacity" className="text-foreground">Rider Capacity</Label>
                    <Input id="capacity" type="number" placeholder="Max riders" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hours" className="text-foreground">Operating Hours</Label>
                    <Input id="hours" placeholder="e.g., 9 AM - 9 PM" />
                  </div>
                </div>
                <Button className="velvoro-button-primary">Update Configuration</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="requests" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">Pending Approvals</CardTitle>
                <CardDescription className="text-muted-foreground">Review rider requests for early logout and shift changes</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-foreground">Request ID</TableHead>
                      <TableHead className="text-foreground">Rider</TableHead>
                      <TableHead className="text-foreground">Type</TableHead>
                      <TableHead className="text-foreground">Reason</TableHead>
                      <TableHead className="text-foreground">Timestamp</TableHead>
                      <TableHead className="text-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingRequests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-medium text-foreground">{request.id}</TableCell>
                        <TableCell className="text-foreground">{request.rider}</TableCell>
                        <TableCell className="text-foreground">{request.type}</TableCell>
                        <TableCell className="text-foreground">{request.reason}</TableCell>
                        <TableCell className="text-foreground">{request.timestamp}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button size="sm" className="velvoro-button-primary">
                              Approve
                            </Button>
                            <Button size="sm" variant="outline" className="border-border hover:bg-accent">
                              Reject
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

          <TabsContent value="roads" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">Road Management</CardTitle>
                <CardDescription className="text-muted-foreground">Flag closed roads and manage routing restrictions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="road-name" className="text-foreground">Road Name</Label>
                    <Input id="road-name" placeholder="Enter road name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reason" className="text-foreground">Reason</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select reason" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="construction">Construction</SelectItem>
                        <SelectItem value="accident">Accident</SelectItem>
                        <SelectItem value="flooding">Flooding</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button className="w-full velvoro-button-primary">
                      <Ban className="w-4 h-4 mr-2" />
                      Flag Road
                    </Button>
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-foreground">Road Name</TableHead>
                      <TableHead className="text-foreground">Reason</TableHead>
                      <TableHead className="text-foreground">Status</TableHead>
                      <TableHead className="text-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {flaggedRoads.map((road) => (
                      <TableRow key={road.id}>
                        <TableCell className="font-medium text-foreground">{road.name}</TableCell>
                        <TableCell className="text-foreground">{road.reason}</TableCell>
                        <TableCell>
                          <Badge variant="destructive">{road.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button size="sm" variant="outline" className="border-border hover:bg-accent">
                            Unblock
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="riders" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">Rider Management</CardTitle>
                <CardDescription className="text-muted-foreground">Block/unblock riders and manage suspensions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="rider-select" className="text-foreground">Select Rider</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose rider" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="john">John Doe</SelectItem>
                        <SelectItem value="sarah">Sarah Lee</SelectItem>
                        <SelectItem value="mike">Mike Johnson</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="block-reason" className="text-foreground">Reason</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select reason" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="violation">Policy Violation</SelectItem>
                        <SelectItem value="performance">Poor Performance</SelectItem>
                        <SelectItem value="safety">Safety Concern</SelectItem>
                        <SelectItem value="custom">Custom Reason</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end gap-2">
                    <Button variant="destructive" className="flex-1">
                      Block
                    </Button>
                    <Button variant="outline" className="flex-1 border-border hover:bg-accent">
                      Unblock
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="velvoro-card-elevated">
                <CardHeader>
                  <CardTitle className="text-foreground">Daily Performance Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-foreground">Total Deliveries</span>
                    <span className="font-bold text-foreground">234</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Average Store OTD</span>
                    <span className="font-bold text-green-400">91%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Customer Complaints</span>
                    <span className="font-bold text-red-400">3</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Rider Punctuality</span>
                    <span className="font-bold text-green-400">96%</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="velvoro-card-elevated">
                <CardHeader>
                  <CardTitle className="text-foreground">Weekly Trends</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Performance Trend</span>
                    <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      +2.3%
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Customer Satisfaction</span>
                    <Badge className="bg-primary/20 text-primary border border-primary/30">
                      <Star className="h-3 w-3 mr-1" />
                      4.8/5
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Violation Rate</span>
                    <Badge className="bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      -0.5%
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
