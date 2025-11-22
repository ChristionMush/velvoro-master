"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Clock, Package, Phone, AlertTriangle, QrCode, Star } from "lucide-react"

interface RiderDashboardProps {
  username: string
}

export default function RiderDashboard({ username }: RiderDashboardProps) {
  const [selectedShifts, setSelectedShifts] = useState<string[]>([])
  const [currentOrder, setCurrentOrder] = useState(null)

  const weekDays = [
    { id: "sat", label: "Saturday", time: "8 PM - 11 PM" },
    { id: "sun", label: "Sunday", time: "12 PM - 8 PM" },
    { id: "mon", label: "Monday", time: "11 AM - 2 PM" },
    { id: "tue", label: "Tuesday", time: "5 PM - 9 PM" },
    { id: "wed", label: "Wednesday", time: "12 PM - 4 PM" },
    { id: "thu", label: "Thursday", time: "6 PM - 10 PM" },
    { id: "fri", label: "Friday", time: "3 PM - 7 PM" },
  ]

  const toggleShift = (shiftId: string) => {
    if (selectedShifts.includes(shiftId)) {
      setSelectedShifts(selectedShifts.filter((id) => id !== shiftId))
    } else if (selectedShifts.length < 5) {
      setSelectedShifts([...selectedShifts, shiftId])
    }
  }

  const mockOrder = {
    id: "ORD-12345",
    parcels: 3,
    qrCodes: ["QR001234567", "QR001234568", "QR001234569"],
    customer: {
      name: "John Smith",
      phone: "+27 123 456 789",
      address: "123 Main Street, Cape Town",
      notes: "Ring doorbell twice",
    },
    alerts: ["18+ content", "fragile items"],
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
                <h1 className="text-xl font-bold text-foreground">Velvoro Rider</h1>
                <p className="text-sm text-muted-foreground">Welcome back, {username}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 py-6 space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="velvoro-card-elevated">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-foreground">Today's Shift</CardTitle>
              <div className="p-2 rounded-lg bg-primary/20 border border-primary/30">
                <Clock className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">5 PM - 9 PM</div>
              <p className="text-xs text-muted-foreground">Store: Main Branch</p>
            </CardContent>
          </Card>

          <Card className="velvoro-card-elevated">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-foreground">Deliveries Today</CardTitle>
              <div className="p-2 rounded-lg bg-green-500/20 border border-green-500/30">
                <Package className="h-4 w-4 text-green-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">12</div>
              <p className="text-xs text-muted-foreground">8 completed, 4 pending</p>
            </CardContent>
          </Card>

          <Card className="velvoro-card-elevated">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-foreground">Performance Score</CardTitle>
              <div className="p-2 rounded-lg bg-yellow-500/20 border border-yellow-500/30">
                <Star className="h-4 w-4 text-yellow-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">4.8/5</div>
              <p className="text-xs text-muted-foreground">Store OTD: 95%</p>
            </CardContent>
          </Card>
        </div>

        {/* Navigation Tabs - Full Width */}
        <Tabs defaultValue="shifts" className="space-y-6">
          <div className="w-full">
            <TabsList className="w-full grid grid-cols-4 h-auto p-1 bg-card/50 backdrop-blur-sm border border-border rounded-xl">
              <TabsTrigger value="shifts" className="nav-tab-enhanced focus-ring-enhanced">
                <Clock className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Shift Scheduling</span>
                <span className="nav-tab-text-mobile">Shifts</span>
              </TabsTrigger>
              <TabsTrigger value="orders" className="nav-tab-enhanced focus-ring-enhanced">
                <Package className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Current Orders</span>
                <span className="nav-tab-text-mobile">Orders</span>
              </TabsTrigger>
              <TabsTrigger value="emergency" className="nav-tab-enhanced focus-ring-enhanced">
                <Phone className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Emergency</span>
                <span className="nav-tab-text-mobile">Emergency</span>
              </TabsTrigger>
              <TabsTrigger value="performance" className="nav-tab-enhanced focus-ring-enhanced">
                <Star className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Performance</span>
                <span className="nav-tab-text-mobile">Stats</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="shifts" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">Weekly Shift Selection</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Select exactly 5 shifts for next week. Must include at least one weekend day.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {weekDays.map((day) => (
                    <div
                      key={day.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-all duration-200 ${
                        selectedShifts.includes(day.id)
                          ? "border-primary bg-primary/10 shadow-sm"
                          : "border-border hover:border-primary/50 hover:bg-accent/50"
                      }`}
                      onClick={() => toggleShift(day.id)}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-medium text-foreground">{day.label}</h3>
                          <p className="text-sm text-muted-foreground">{day.time}</p>
                        </div>
                        {selectedShifts.includes(day.id) && (
                          <Badge className="bg-primary/20 text-primary border border-primary/30">Selected</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex justify-between items-center">
                  <p className="text-sm text-muted-foreground">Selected: {selectedShifts.length}/5 shifts</p>
                  <Button 
                    disabled={selectedShifts.length !== 5}
                    className="velvoro-button-primary"
                  >
                    Submit Roster
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="orders" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">Active Order</CardTitle>
                <CardDescription className="text-muted-foreground">Current delivery in progress</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!currentOrder ? (
                  <div className="text-center py-8">
                    <Package className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="mt-2 text-sm font-medium text-foreground">No active orders</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Waiting for new delivery assignments</p>
                    <Button className="mt-4 velvoro-button-primary" onClick={() => setCurrentOrder(mockOrder)}>
                      Simulate New Order
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-medium text-foreground">Order #{mockOrder.id}</h3>
                      <Badge className="bg-primary/20 text-primary border border-primary/30">{mockOrder.parcels} parcels</Badge>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium text-foreground">QR Codes to Scan:</h4>
                      {mockOrder.qrCodes.map((qr, index) => (
                        <div key={index} className="flex items-center gap-2 p-2 border border-border rounded bg-card/50">
                          <QrCode className="w-4 h-4 text-primary" />
                          <span className="font-mono text-sm text-foreground">{qr}</span>
                          <span className="text-xs text-muted-foreground">Last 3: {qr.slice(-3)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium text-foreground">Alerts:</h4>
                      {mockOrder.alerts.map((alert, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 p-3 bg-yellow-500/20 border border-yellow-500/30 rounded"
                        >
                          <AlertTriangle className="w-4 h-4 text-yellow-400" />
                          <span className="text-sm text-yellow-400 font-medium">{alert}</span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium text-foreground">Customer Details:</h4>
                      <div className="p-3 bg-card/50 border border-border rounded">
                        <p className="text-foreground">
                          <strong>Name:</strong> {mockOrder.customer.name}
                        </p>
                        <p className="text-foreground">
                          <strong>Phone:</strong> {mockOrder.customer.phone}
                        </p>
                        <p className="text-foreground">
                          <strong>Address:</strong> {mockOrder.customer.address}
                        </p>
                        <p className="text-foreground">
                          <strong>Notes:</strong> {mockOrder.customer.notes}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button className="flex-1 velvoro-button-primary">Mark as Collected</Button>
                      <Button variant="outline" className="flex-1 border-border hover:bg-accent">
                        Complete Delivery
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="emergency" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-red-400">Emergency Contacts</CardTitle>
                <CardDescription className="text-muted-foreground">Use only in case of emergency</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button variant="destructive" className="w-full h-16 text-lg">
                  <Phone className="w-6 h-6 mr-2" />
                  Hospital (911)
                </Button>
                <Button variant="destructive" className="w-full h-16 text-lg">
                  <Phone className="w-6 h-6 mr-2" />
                  Police (10111)
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="velvoro-card-elevated">
                <CardHeader>
                  <CardTitle className="text-foreground">Weekly Performance</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-foreground">Store OTD</span>
                    <span className="font-bold text-green-400">95%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Velvoro OTD</span>
                    <span className="font-bold text-green-400">92%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Customer Rating</span>
                    <span className="font-bold text-primary">4.8/5</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Deliveries Completed</span>
                    <span className="font-bold text-foreground">67</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="velvoro-card-elevated">
                <CardHeader>
                  <CardTitle className="text-foreground">Feedback Highlights</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="p-3 bg-green-500/20 border border-green-500/30 rounded">
                      <p className="text-sm text-green-400">"Very professional and fast delivery!"</p>
                    </div>
                    <div className="p-3 bg-blue-500/20 border border-blue-500/30 rounded">
                      <p className="text-sm text-blue-400">"Rider was very careful with fragile items."</p>
                    </div>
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
