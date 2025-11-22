"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TrendingUp, TrendingDown, AlertTriangle, Building, Users, Star, BarChart } from "lucide-react"

interface RegionalDashboardProps {
  username: string
}

export default function RegionalDashboard({ username }: RegionalDashboardProps) {
  const stores = [
    { id: "store-1", name: "Main Branch", otl: "Alice Johnson", performance: 95, riders: 8, status: "excellent" },
    { id: "store-2", name: "North Branch", otl: "Bob Smith", performance: 87, riders: 6, status: "good" },
    { id: "store-3", name: "South Branch", otl: "Carol Davis", performance: 68, riders: 5, status: "needs_attention" },
    { id: "store-4", name: "East Branch", otl: "David Wilson", performance: 92, riders: 7, status: "good" },
    { id: "store-5", name: "West Branch", otl: "Eva Brown", performance: 89, riders: 6, status: "good" },
  ]

  const alerts = [
    {
      id: "alert-1",
      type: "Performance Drop",
      store: "South Branch",
      message: "Performance below 70% threshold",
      severity: "high",
      timestamp: "2024-01-15 14:30",
    },
    {
      id: "alert-2",
      type: "Rider Shortage",
      store: "North Branch",
      message: "Only 4/6 riders online 90 minutes into shift",
      severity: "medium",
      timestamp: "2024-01-15 13:45",
    },
  ]

  const getPerformanceColor = (performance: number) => {
    if (performance >= 90) return "text-green-400 font-bold"
    if (performance >= 80) return "text-yellow-400 font-bold"
    return "text-red-400 font-bold"
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "excellent":
        return <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">Excellent</Badge>
      case "good":
        return <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30">Good</Badge>
      case "needs_attention":
        return <Badge className="bg-red-500/20 text-red-400 border border-red-500/30">Needs Attention</Badge>
      default:
        return <Badge variant="secondary">Unknown</Badge>
    }
  }

  const averagePerformance = stores.reduce((sum, store) => sum + store.performance, 0) / stores.length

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
                <h1 className="text-xl font-bold text-foreground">Velvoro Regional Manager</h1>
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
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Total Stores</CardTitle>
              <div className="p-1.5 sm:p-2 rounded-lg bg-primary/20 border border-primary/30">
                <Building className="h-3 w-3 sm:h-4 sm:w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-foreground mb-1">{stores.length}</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">Across region</p>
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
              <div className="stats-number text-2xl sm:text-3xl font-bold text-green-400 mb-1">
                {averagePerformance.toFixed(1)}%
              </div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">
                {averagePerformance >= 70 ? "Above threshold" : "Below threshold"}
              </p>
            </CardContent>
          </Card>

          <Card className="velvoro-card-elevated stats-card-mobile">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Total Riders</CardTitle>
              <div className="p-1.5 sm:p-2 rounded-lg bg-blue-500/20 border border-blue-500/30">
                <Users className="h-3 w-3 sm:h-4 sm:w-4 text-blue-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-foreground mb-1">
                {stores.reduce((sum, store) => sum + store.riders, 0)}
              </div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">Active across all stores</p>
            </CardContent>
          </Card>

          <Card className="velvoro-card-elevated stats-card-mobile">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Active Alerts</CardTitle>
              <div className="p-1.5 sm:p-2 rounded-lg bg-red-500/20 border border-red-500/30">
                <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 text-red-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-red-400 mb-1">{alerts.length}</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">Require attention</p>
            </CardContent>
          </Card>
        </div>

        {/* Navigation Tabs - Full Width */}
        <Tabs defaultValue="overview" className="space-y-6">
          <div className="w-full">
            <TabsList className="w-full grid grid-cols-4 h-auto p-1 bg-card/50 backdrop-blur-sm border border-border rounded-xl">
              <TabsTrigger value="overview" className="nav-tab-enhanced focus-ring-enhanced">
                <Building className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Store Overview</span>
                <span className="nav-tab-text-mobile">Stores</span>
              </TabsTrigger>
              <TabsTrigger value="alerts" className="nav-tab-enhanced focus-ring-enhanced">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Active Alerts</span>
                <span className="nav-tab-text-mobile">Alerts</span>
              </TabsTrigger>
              <TabsTrigger value="performance" className="nav-tab-enhanced focus-ring-enhanced">
                <BarChart className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Performance Analysis</span>
                <span className="nav-tab-text-mobile">Analysis</span>
              </TabsTrigger>
              <TabsTrigger value="trends" className="nav-tab-enhanced focus-ring-enhanced">
                <TrendingUp className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Regional Trends</span>
                <span className="nav-tab-text-mobile">Trends</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">Store Performance Overview</CardTitle>
                <CardDescription className="text-muted-foreground">Monitor all stores under regional management</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-foreground">Store Name</TableHead>
                      <TableHead className="text-foreground">OTL Manager</TableHead>
                      <TableHead className="text-foreground">Performance</TableHead>
                      <TableHead className="text-foreground">Active Riders</TableHead>
                      <TableHead className="text-foreground">Status</TableHead>
                      <TableHead className="text-foreground">Last Update</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stores.map((store) => (
                      <TableRow key={store.id}>
                        <TableCell className="font-medium text-foreground">{store.name}</TableCell>
                        <TableCell className="text-foreground">{store.otl}</TableCell>
                        <TableCell className={getPerformanceColor(store.performance)}>{store.performance}%</TableCell>
                        <TableCell className="text-foreground">{store.riders}</TableCell>
                        <TableCell>{getStatusBadge(store.status)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {Math.floor(Math.random() * 30) + 1} min ago
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="alerts" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">Active Alerts</CardTitle>
                <CardDescription className="text-muted-foreground">Critical issues requiring immediate attention</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-4 border rounded-lg ${
                        alert.severity === "high" 
                          ? "border-red-500/30 bg-red-500/10" 
                          : "border-yellow-500/30 bg-yellow-500/10"
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle
                            className={`w-5 h-5 ${alert.severity === "high" ? "text-red-400" : "text-yellow-400"}`}
                          />
                          <h3 className="font-medium text-foreground">{alert.type}</h3>
                          <Badge
                            variant={alert.severity === "high" ? "destructive" : "default"}
                            className={alert.severity === "high" 
                              ? "" 
                              : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"}
                          >
                            {alert.severity}
                          </Badge>
                        </div>
                        <span className="text-sm text-muted-foreground">{alert.timestamp}</span>
                      </div>
                      <p className={`text-sm mb-2 ${
                        alert.severity === "high" ? "text-red-400" : "text-yellow-400"
                      }`}>
                        <strong>{alert.store}:</strong> {alert.message}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="performance" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="velvoro-card-elevated">
                <CardHeader>
                  <CardTitle className="text-foreground">Performance Distribution</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-foreground">Excellent (90%+)</span>
                    <span className="font-bold text-green-400">
                      {stores.filter((s) => s.performance >= 90).length} stores
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Good (80-89%)</span>
                    <span className="font-bold text-blue-400">
                      {stores.filter((s) => s.performance >= 80 && s.performance < 90).length} stores
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Needs Attention (&lt;80%)</span>
                    <span className="font-bold text-red-400">
                      {stores.filter((s) => s.performance < 80).length} stores
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="velvoro-card-elevated">
                <CardHeader>
                  <CardTitle className="text-foreground">Key Metrics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-foreground">Best Performing Store</span>
                    <span className="font-bold text-green-400">
                      {stores.reduce((best, store) => (store.performance > best.performance ? store : best)).name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Lowest Performing Store</span>
                    <span className="font-bold text-red-400">
                      {stores.reduce((worst, store) => (store.performance < worst.performance ? store : worst)).name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Performance Range</span>
                    <span className="font-bold text-foreground">
                      {Math.min(...stores.map((s) => s.performance))}% - {Math.max(...stores.map((s) => s.performance))}%
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="trends" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="velvoro-card-elevated">
                <CardHeader>
                  <CardTitle className="text-foreground">Weekly Trends</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Overall Performance</span>
                    <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">
                      <TrendingUp className="w-3 h-3 mr-1" />
                      +2.1%
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Customer Satisfaction</span>
                    <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">
                      <TrendingUp className="w-3 h-3 mr-1" />
                      +0.3
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Delivery Volume</span>
                    <Badge className="bg-red-500/20 text-red-400 border border-red-500/30">
                      <TrendingDown className="w-3 h-3 mr-1" />
                      -1.2%
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className="velvoro-card-elevated">
                <CardHeader>
                  <CardTitle className="text-foreground">Monthly Comparison</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">This Month</span>
                    <span className="font-bold text-primary">91.2%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Last Month</span>
                    <span className="font-medium text-muted-foreground">89.1%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Change</span>
                    <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">+2.1%</Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className="velvoro-card-elevated">
                <CardHeader>
                  <CardTitle className="text-foreground">Regional Goals</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Target Performance</span>
                    <span className="font-bold text-foreground">85%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Current Average</span>
                    <span className="font-bold text-green-400">91.2%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground">Goal Status</span>
                    <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">Exceeded</Badge>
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
