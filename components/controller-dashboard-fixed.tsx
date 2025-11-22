"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { MapPin, Clock, Package, Users, AlertTriangle, CheckCircle, XCircle, Plus, Star } from "lucide-react"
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

interface ControllerDashboardProps {
    username: string
}

// Main dashboard component wrapped with error handling
function ControllerDashboardContent({ username }: ControllerDashboardProps) {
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
    ])

    const [selectedOrder, setSelectedOrder] = useState(null)

    // Order creation state - removed showOrderCreation since create tab is always available
    const [showBranding, setShowBranding] = useState(true)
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

    // Hide branding after 3 seconds and set loading complete
    useEffect(() => {
        const timer = setTimeout(() => {
            setShowBranding(false)
            setIsLoading(false)
        }, 3000)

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

    const getStatusColor = (status: string) => {
        switch (status) {
            case "collecting":
                return "status-collecting"
            case "in_transit":
                return "status-in-transit"
            case "delivered":
                return "status-delivered"
            case "cancelled":
                return "status-cancelled"
            case "pending":
                return "status-pending"
            default:
                return "status-pending"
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
    if (isLoading || showBranding) {
        return (
            <div className="space-y-6">
                {/* Powered by Bonus Works Branding */}
                {showBranding && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg p-8 text-center shadow-xl">
                            <div className="flex items-center justify-center gap-3 mb-4">
                                <Star className="h-8 w-8 text-blue-600" />
                                <h2 className="text-2xl font-bold text-gray-900">Velvoro Controller</h2>
                            </div>
                            <p className="text-gray-600 mb-2">Enhanced Order Management System</p>
                            <p className="text-sm text-gray-500">Powered by Bonus Works</p>
                        </div>
                    </div>
                )}

                {!showBranding && (
                    <PageLoading
                        title="Loading Controller Dashboard"
                        message="Initializing order management system..."
                    />
                )}
            </div>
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
                        <div className="text-right">
                            <p className="text-sm font-medium text-foreground">Store Dashboard</p>
                            <p className="text-xs text-muted-foreground">Powered by Bonus Works</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="px-6 py-6 space-y-8">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card className="velvoro-card-elevated">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                            <CardTitle className="text-sm font-medium text-foreground">Active Orders</CardTitle>
                            <div className="p-2 rounded-lg bg-primary/20">
                                <Package className="h-4 w-4 text-primary" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-foreground mb-1">{23 + createdOrders.length}</div>
                            <p className="text-sm text-muted-foreground">
                                <span className="text-yellow-400">8 collecting</span>, <span className="text-blue-400">{15 + createdOrders.length} in transit</span>
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="velvoro-card-elevated">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                            <CardTitle className="text-sm font-medium text-foreground">Online Riders</CardTitle>
                            <div className="p-2 rounded-lg bg-green-500/20">
                                <Users className="h-4 w-4 text-green-400" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-foreground mb-1">18</div>
                            <p className="text-sm text-muted-foreground">
                                Out of <span className="text-foreground font-medium">25</span> scheduled
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="velvoro-card-elevated">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                            <CardTitle className="text-sm font-medium text-foreground">Avg Response Time</CardTitle>
                            <div className="p-2 rounded-lg bg-blue-500/20">
                                <Clock className="h-4 w-4 text-blue-400" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-green-400 mb-1">2.3 min</div>
                            <p className="text-sm text-muted-foreground">
                                Target: <span className="text-foreground">3 min</span>
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="velvoro-card-elevated">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                            <CardTitle className="text-sm font-medium text-foreground">Pickup Alerts</CardTitle>
                            <div className="p-2 rounded-lg bg-red-500/20">
                                <AlertTriangle className="h-4 w-4 text-red-400" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-bold text-red-400 mb-1">{pickupAlerts.length}</div>
                            <p className="text-sm text-muted-foreground">
                                <span className="text-red-400 font-medium">{pickupAlerts.filter(a => a.timeOverdue >= 30).length} critical</span>
                            </p>
                        </CardContent>
                    </Card>
                </div>
                {/* Navigation Tabs */}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <TabsList className="grid w-full sm:w-auto grid-cols-2 sm:grid-cols-7 h-auto p-1 bg-card/50 backdrop-blur-sm border border-border">
                            <TabsTrigger value="tracking" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-4 py-2">
                                <MapPin className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Live Tracking</span>
                                <span className="sm:hidden">Track</span>
                            </TabsTrigger>
                            <TabsTrigger value="orders" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-4 py-2">
                                <Package className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Orders</span>
                                <span className="sm:hidden">Orders</span>
                            </TabsTrigger>
                            <TabsTrigger value="create-order" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-4 py-2">
                                <Plus className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Create</span>
                                <span className="sm:hidden">New</span>
                            </TabsTrigger>
                            <TabsTrigger value="riders" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-4 py-2">
                                <Users className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Riders</span>
                                <span className="sm:hidden">Riders</span>
                            </TabsTrigger>
                            <TabsTrigger value="violations" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-4 py-2">
                                <AlertTriangle className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Violations</span>
                                <span className="sm:hidden">Issues</span>
                            </TabsTrigger>
                            <TabsTrigger value="reports" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-4 py-2">
                                <Star className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Reports</span>
                                <span className="sm:hidden">Reports</span>
                            </TabsTrigger>
                            <TabsTrigger value="action-logs" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground px-4 py-2">
                                <Clock className="h-4 w-4 mr-2" />
                                <span className="hidden sm:inline">Logs</span>
                                <span className="sm:hidden">Logs</span>
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="tracking" className="space-y-6">
                        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                            {/* Live Map - Takes up more space */}
                            <div className="xl:col-span-3">
                                <Card className="velvoro-card-elevated">
                                    <CardHeader className="pb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 rounded-lg bg-blue-500/20 border border-blue-500/30">
                                                <MapPin className="h-5 w-5 text-blue-400" />
                                            </div>
                                            <div>
                                                <CardTitle className="text-lg text-foreground">Live Order Tracking</CardTitle>
                                                <CardDescription className="text-muted-foreground">
                                                    Real-time rider locations and order status monitoring
                                                </CardDescription>
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <LiveOrderMap orders={liveOrders} selectedOrder={selectedOrder} onOrderSelect={setSelectedOrder} />
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Sidebar with Orders and Alerts */}
                            <div className="xl:col-span-1 space-y-4">
                                {/* Pickup Monitoring Widget */}
                                <PickupMonitoringWidget
                                    alerts={pickupAlerts}
                                    onAlertAction={handlePickupAlertAction}
                                />

                                {/* Active Orders List */}
                                <Card className="velvoro-card-elevated">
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
                                    <CardContent className="space-y-2 max-h-96 overflow-y-auto">
                                        {liveOrders.map((order) => (
                                            <div
                                                key={order.id}
                                                className={`p-2 border rounded-md cursor-pointer transition-all duration-200 ${selectedOrder?.id === order.id
                                                    ? "border-primary bg-primary/10 shadow-sm"
                                                    : "border-border hover:border-primary/50 hover:bg-accent/50"
                                                    }`}
                                                onClick={() => setSelectedOrder(order)}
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
                                    <Card className="velvoro-card-elevated">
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
                                                <Button size="sm" className="w-full text-xs">
                                                    Contact Rider
                                                </Button>
                                                <Button size="sm" variant="outline" className="w-full text-xs">
                                                    Reassign Order
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        </div>
                    </TabsContent>
                    <TabsContent value="orders" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Active Orders Monitoring</CardTitle>
                                <CardDescription>Real-time tracking of all delivery orders</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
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
                                                        <Button size="sm" variant="outline">
                                                            <MapPin className="w-3 h-3" />
                                                        </Button>
                                                        <Button size="sm" variant="outline">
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

                    <TabsContent value="create-order" className="space-y-4">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Order Creation Form */}
                            <div>
                                <OrderCreationForm
                                    onOrderCreated={handleOrderCreated}
                                    onCancel={handleOrderCreationCancel}
                                />
                            </div>

                            {/* Rider Recommendations Panel (shown when manual assignment is selected) */}
                            <div className="space-y-4">
                                {riderRecommendations.length > 0 && (
                                    <RiderRecommendationPanel
                                        recommendations={riderRecommendations}
                                        onRiderSelect={(riderId) => {
                                            // This would be handled by the OrderCreationForm component
                                            console.log('Rider selected:', riderId)
                                        }}
                                    />
                                )}

                                {/* Pickup Monitoring Widget */}
                                <PickupMonitoringWidget
                                    alerts={pickupAlerts}
                                    onAlertAction={handlePickupAlertAction}
                                />
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="riders" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Rider Status Overview</CardTitle>
                                <CardDescription>Current location and status of all riders</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {["John Doe", "Mike Johnson", "Sarah Lee", "Tom Wilson", "Lisa Chen"].map((rider, index) => (
                                        <div key={rider} className="p-4 border rounded-lg">
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="font-medium">{rider}</h3>
                                                <Badge variant={index < 3 ? "default" : "secondary"}>{index < 3 ? "Active" : "Available"}</Badge>
                                            </div>
                                            <p className="text-sm text-gray-600 mb-2">
                                                Location: {index % 2 === 0 ? "Main Store" : "En route"}
                                            </p>
                                            <p className="text-sm text-gray-600">Last update: {Math.floor(Math.random() * 5) + 1} min ago</p>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="violations" className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Violation Reports</CardTitle>
                                <CardDescription>Review and manage rider violations</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Violation ID</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Rider(s)</TableHead>
                                            <TableHead>Timestamp</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {violations.map((violation) => (
                                            <TableRow key={violation.id}>
                                                <TableCell className="font-medium">{violation.id}</TableCell>
                                                <TableCell>{violation.type}</TableCell>
                                                <TableCell>{violation.riders.join(", ")}</TableCell>
                                                <TableCell>{violation.timestamp}</TableCell>
                                                <TableCell>
                                                    <Badge variant={violation.status === "approved" ? "default" : "secondary"}>
                                                        {violation.status.replace("_", " ")}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex gap-1">
                                                        <Button size="sm" variant="outline">
                                                            Review
                                                        </Button>
                                                        <Button size="sm" variant="outline">
                                                            Approve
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