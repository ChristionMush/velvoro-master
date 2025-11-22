"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Users, Building, Settings, AlertTriangle, CheckCircle, XCircle, Star, Shield, Activity, FileText } from "lucide-react"

interface AdminDashboardProps {
  username: string
}

export default function AdminDashboard({ username }: AdminDashboardProps) {
  const [users] = useState([
    {
      id: "user-1",
      name: "Alice Johnson",
      role: "OTL",
      email: "alice@velvoro.com",
      status: "active",
      lastLogin: "2024-01-15 09:30",
    },
    {
      id: "user-2",
      name: "Bob Smith",
      role: "Controller",
      email: "bob@velvoro.com",
      status: "active",
      lastLogin: "2024-01-15 08:45",
    },
    {
      id: "user-3",
      name: "Carol Davis",
      role: "Regional Manager",
      email: "carol@velvoro.com",
      status: "inactive",
      lastLogin: "2024-01-14 16:20",
    },
    {
      id: "user-4",
      name: "David Wilson",
      role: "OTL",
      email: "david@velvoro.com",
      status: "active",
      lastLogin: "2024-01-15 10:15",
    },
  ])

  const [escalations] = useState([
    {
      id: "ESC-001",
      type: "Elimination Request",
      description: "Multi-rider violation - proximity during delivery",
      riders: ["John Doe", "Mike Johnson"],
      requestedBy: "Alice Johnson (OTL)",
      timestamp: "2024-01-15 14:30",
      status: "pending",
      severity: "high",
    },
    {
      id: "ESC-002",
      type: "Performance Issue",
      description: "Store performance below 70% for 3 consecutive days",
      store: "South Branch",
      requestedBy: "Carol Davis (Regional)",
      timestamp: "2024-01-15 12:15",
      status: "under_review",
      severity: "medium",
    },
  ])

  const [systemMetrics] = useState({
    totalUsers: 156,
    activeRiders: 89,
    totalStores: 12,
    systemUptime: "99.8%",
    dailyOrders: 1247,
    avgPerformance: 91.2,
  })

  const getRoleBadge = (role: string) => {
    const colors = {
      OTL: "bg-blue-500/20 text-blue-400 border border-blue-500/30",
      Controller: "bg-green-500/20 text-green-400 border border-green-500/30",
      "Regional Manager": "bg-purple-500/20 text-purple-400 border border-purple-500/30",
      Rider: "bg-gray-500/20 text-gray-400 border border-gray-500/30",
    }
    return <Badge className={colors[role] || "bg-gray-500/20 text-gray-400 border border-gray-500/30"}>{role}</Badge>
  }

  const getStatusBadge = (status: string) => {
    return status === "active" ? (
      <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">Active</Badge>
    ) : (
      <Badge className="bg-red-500/20 text-red-400 border border-red-500/30">Inactive</Badge>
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
                <h1 className="text-xl font-bold text-foreground">Velvoro Central Admin</h1>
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
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Total Users</CardTitle>
              <div className="p-1.5 sm:p-2 rounded-lg bg-primary/20 border border-primary/30">
                <Users className="h-3 w-3 sm:h-4 sm:w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-foreground mb-1">{systemMetrics.totalUsers}</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">{systemMetrics.activeRiders} active riders</p>
            </CardContent>
          </Card>

          <Card className="velvoro-card-elevated stats-card-mobile">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">System Health</CardTitle>
              <div className="p-1.5 sm:p-2 rounded-lg bg-green-500/20 border border-green-500/30">
                <Settings className="h-3 w-3 sm:h-4 sm:w-4 text-green-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-green-400 mb-1">{systemMetrics.systemUptime}</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">Uptime this month</p>
            </CardContent>
          </Card>

          <Card className="velvoro-card-elevated stats-card-mobile">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Daily Orders</CardTitle>
              <div className="p-1.5 sm:p-2 rounded-lg bg-blue-500/20 border border-blue-500/30">
                <Building className="h-3 w-3 sm:h-4 sm:w-4 text-blue-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-foreground mb-1">{systemMetrics.dailyOrders.toLocaleString()}</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">Across {systemMetrics.totalStores} stores</p>
            </CardContent>
          </Card>

          <Card className="velvoro-card-elevated stats-card-mobile">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-3">
              <CardTitle className="card-title text-xs sm:text-sm font-medium text-foreground">Pending Escalations</CardTitle>
              <div className="p-1.5 sm:p-2 rounded-lg bg-red-500/20 border border-red-500/30">
                <AlertTriangle className="h-3 w-3 sm:h-4 sm:w-4 text-red-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="stats-number text-2xl sm:text-3xl font-bold text-red-400 mb-1">{escalations.length}</div>
              <p className="stats-description text-xs sm:text-sm text-muted-foreground">Require admin approval</p>
            </CardContent>
          </Card>
        </div>

        {/* Navigation Tabs - Full Width */}
        <Tabs defaultValue="users" className="space-y-6">
          <div className="w-full">
            <TabsList className="w-full grid grid-cols-5 h-auto p-1 bg-card/50 backdrop-blur-sm border border-border rounded-xl">
              <TabsTrigger value="users" className="nav-tab-enhanced focus-ring-enhanced">
                <Users className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">User Management</span>
                <span className="nav-tab-text-mobile">Users</span>
              </TabsTrigger>
              <TabsTrigger value="escalations" className="nav-tab-enhanced focus-ring-enhanced">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Escalations</span>
                <span className="nav-tab-text-mobile">Escalations</span>
              </TabsTrigger>
              <TabsTrigger value="permissions" className="nav-tab-enhanced focus-ring-enhanced">
                <Shield className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Permissions</span>
                <span className="nav-tab-text-mobile">Permissions</span>
              </TabsTrigger>
              <TabsTrigger value="system" className="nav-tab-enhanced focus-ring-enhanced">
                <Activity className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">System Overview</span>
                <span className="nav-tab-text-mobile">System</span>
              </TabsTrigger>
              <TabsTrigger value="audit" className="nav-tab-enhanced focus-ring-enhanced">
                <FileText className="h-4 w-4 flex-shrink-0" />
                <span className="nav-tab-text-desktop">Audit Logs</span>
                <span className="nav-tab-text-mobile">Audit</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="users" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">User Account Management</CardTitle>
                <CardDescription className="text-muted-foreground">Create, edit, and manage user accounts across the system</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="user-name" className="text-foreground">Full Name</Label>
                    <Input id="user-name" placeholder="Enter full name" className="bg-card border-border" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="user-email" className="text-foreground">Email</Label>
                    <Input id="user-email" type="email" placeholder="Enter email" className="bg-card border-border" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="user-role" className="text-foreground">Role</Label>
                    <Select>
                      <SelectTrigger className="bg-card border-border">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="rider">Rider</SelectItem>
                        <SelectItem value="controller">Controller</SelectItem>
                        <SelectItem value="otl">OTL</SelectItem>
                        <SelectItem value="regional">Regional Manager</SelectItem>
                        <SelectItem value="admin">Central Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button className="w-full velvoro-button-primary">Create User</Button>
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-foreground">Name</TableHead>
                      <TableHead className="text-foreground">Email</TableHead>
                      <TableHead className="text-foreground">Role</TableHead>
                      <TableHead className="text-foreground">Status</TableHead>
                      <TableHead className="text-foreground">Last Login</TableHead>
                      <TableHead className="text-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium text-foreground">{user.name}</TableCell>
                        <TableCell className="text-foreground">{user.email}</TableCell>
                        <TableCell>{getRoleBadge(user.role)}</TableCell>
                        <TableCell>{getStatusBadge(user.status)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{user.lastLogin}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button size="sm" variant="outline" className="border-border hover:bg-accent">Edit</Button>
                            <Button size="sm" variant="outline" className="border-border hover:bg-accent">Reset Password</Button>
                            <Button size="sm" variant="destructive">Delete</Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="escalations" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">Escalation Management</CardTitle>
                <CardDescription className="text-muted-foreground">Review and approve critical escalations from regional managers and OTLs</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {escalations.map((escalation) => (
                    <div
                      key={escalation.id}
                      className={`p-4 border rounded-lg ${
                        escalation.severity === "high" 
                          ? "border-red-500/30 bg-red-500/10" 
                          : "border-yellow-500/30 bg-yellow-500/10"
                      }`}
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2">
                          <AlertTriangle
                            className={`w-5 h-5 ${escalation.severity === "high" ? "text-red-400" : "text-yellow-400"}`}
                          />
                          <h3 className="font-medium text-foreground">{escalation.type}</h3>
                          <Badge
                            variant={escalation.severity === "high" ? "destructive" : "default"}
                            className={escalation.severity === "high" 
                              ? "" 
                              : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"}
                          >
                            {escalation.severity}
                          </Badge>
                        </div>
                        <span className="text-sm text-muted-foreground">{escalation.timestamp}</span>
                      </div>

                      <p className="text-sm text-foreground mb-2">{escalation.description}</p>

                      <div className="text-sm text-muted-foreground mb-3">
                        <strong className="text-foreground">Requested by:</strong> {escalation.requestedBy}
                        {escalation.riders && (
                          <>
                            <br />
                            <strong className="text-foreground">Involved riders:</strong> {escalation.riders.join(", ")}
                          </>
                        )}
                        {escalation.store && (
                          <>
                            <br />
                            <strong className="text-foreground">Store:</strong> {escalation.store}
                          </>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Button size="sm" className="velvoro-button-primary flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Approve
                        </Button>
                        <Button size="sm" variant="outline" className="flex items-center gap-1 border-border hover:bg-accent">
                          <XCircle className="w-3 h-3" />
                          Reject
                        </Button>
                        <Button size="sm" variant="outline" className="border-border hover:bg-accent">View Details</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="permissions" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">Role-Based Permissions</CardTitle>
                <CardDescription className="text-muted-foreground">Manage access permissions for different user roles</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-medium text-foreground">Controller Permissions</h3>
                    <div className="space-y-2">
                      {[
                        "View live orders",
                        "Reassign orders",
                        "Approve cancellations",
                        "Access rider tracking",
                        "Generate reports",
                      ].map((permission, index) => (
                        <div key={index} className="flex items-center justify-between p-2 border border-border rounded bg-card/50">
                          <span className="text-sm text-foreground">{permission}</span>
                          <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">Enabled</Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-medium text-foreground">OTL Permissions</h3>
                    <div className="space-y-2">
                      {[
                        "Manage store shifts",
                        "Block/unblock riders",
                        "Flag roads",
                        "Approve early logout",
                        "View performance reports",
                      ].map((permission, index) => (
                        <div key={index} className="flex items-center justify-between p-2 border border-border rounded bg-card/50">
                          <span className="text-sm text-foreground">{permission}</span>
                          <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">Enabled</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="velvoro-card-elevated">
                <CardHeader>
                  <CardTitle className="text-foreground">System Performance</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-foreground">System Uptime</span>
                    <span className="font-bold text-green-400">{systemMetrics.systemUptime}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Average Response Time</span>
                    <span className="font-bold text-foreground">245ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Database Performance</span>
                    <span className="font-bold text-green-400">Optimal</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Active Connections</span>
                    <span className="font-bold text-foreground">1,247</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="velvoro-card-elevated">
                <CardHeader>
                  <CardTitle className="text-foreground">Platform Statistics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-foreground">Total Orders Today</span>
                    <span className="font-bold text-foreground">{systemMetrics.dailyOrders.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Average Performance</span>
                    <span className="font-bold text-green-400">{systemMetrics.avgPerformance}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">Active Stores</span>
                    <span className="font-bold text-foreground">{systemMetrics.totalStores}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-foreground">System Version</span>
                    <span className="font-bold text-foreground">v2.1.3</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="audit" className="space-y-4">
            <Card className="velvoro-card-elevated">
              <CardHeader>
                <CardTitle className="text-foreground">System Audit Logs</CardTitle>
                <CardDescription className="text-muted-foreground">Track all system activities and user actions</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-foreground">Timestamp</TableHead>
                      <TableHead className="text-foreground">User</TableHead>
                      <TableHead className="text-foreground">Action</TableHead>
                      <TableHead className="text-foreground">Resource</TableHead>
                      <TableHead className="text-foreground">IP Address</TableHead>
                      <TableHead className="text-foreground">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      {
                        timestamp: "2024-01-15 14:30:15",
                        user: "Alice Johnson",
                        action: "Block Rider",
                        resource: "John Doe",
                        ip: "192.168.1.100",
                        status: "Success",
                      },
                      {
                        timestamp: "2024-01-15 14:25:42",
                        user: "Bob Smith",
                        action: "Reassign Order",
                        resource: "ORD-12345",
                        ip: "192.168.1.101",
                        status: "Success",
                      },
                      {
                        timestamp: "2024-01-15 14:20:18",
                        user: "Carol Davis",
                        action: "Generate Report",
                        resource: "Performance Report",
                        ip: "192.168.1.102",
                        status: "Success",
                      },
                    ].map((log, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-mono text-sm text-foreground">{log.timestamp}</TableCell>
                        <TableCell className="text-foreground">{log.user}</TableCell>
                        <TableCell className="text-foreground">{log.action}</TableCell>
                        <TableCell className="text-foreground">{log.resource}</TableCell>
                        <TableCell className="font-mono text-sm text-foreground">{log.ip}</TableCell>
                        <TableCell>
                          <Badge className="bg-green-500/20 text-green-400 border border-green-500/30">{log.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
