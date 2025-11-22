"use client"

import { useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Bike, Shield, Users, Building, Settings } from "lucide-react"

const userRoles = [
  { value: "rider", label: "Rider", icon: Bike, description: "Delivery personnel" },
  { value: "controller", label: "Controller", icon: Shield, description: "Order monitoring & management" },
  { value: "otl", label: "OTL", icon: Users, description: "Operations Team Lead" },
  { value: "regional", label: "Regional Manager", icon: Building, description: "Regional oversight" },
  { value: "admin", label: "Central Admin", icon: Settings, description: "System administration" },
]

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState("")
  const [credentials, setCredentials] = useState({ username: "", password: "" })

  const handleLogin = () => {
    if (selectedRole && credentials.username && credentials.password) {
      // Store role in localStorage for demo purposes
      localStorage.setItem("userRole", selectedRole)
      localStorage.setItem("username", credentials.username)
      window.location.href = "/dashboard"
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="velvoro-gradient fixed inset-0 -z-10" />
      
      <Card className="w-full max-w-lg velvoro-card-elevated">
        <CardHeader className="text-center pb-8">
          <div className="mx-auto mb-6 w-20 h-20 rounded-2xl flex items-center justify-center shadow-lg overflow-hidden">
            <Image 
              src="/velvoro-logo.jpeg" 
              alt="Velvoro Logo" 
              width={80} 
              height={80}
              className="object-contain w-full h-full"
            />
          </div>
          <CardTitle className="text-3xl font-bold text-foreground mb-2">Velvoro</CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            Advanced Delivery Management System
          </CardDescription>
          <div className="text-sm text-muted-foreground mt-2 px-4 py-2 rounded-lg bg-primary/10 border border-primary/20">
            Powered by Bonus Works
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <Label htmlFor="role" className="text-foreground font-medium">Select Your Role</Label>
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger className="velvoro-input h-12">
                <SelectValue placeholder="Choose your role" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                {userRoles.map((role) => (
                  <SelectItem key={role.value} value={role.value} className="hover:bg-accent">
                    <div className="flex items-center gap-3 py-2">
                      <div className="p-1.5 rounded-md bg-primary/20">
                        <role.icon className="w-4 h-4 text-primary" />
                      </div>
                      <div className="text-left">
                        <div className="font-medium text-foreground">{role.label}</div>
                        <div className="text-xs text-muted-foreground">{role.description}</div>
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <Label htmlFor="username" className="text-foreground font-medium">Username</Label>
            <Input
              id="username"
              placeholder="Enter your username"
              value={credentials.username}
              onChange={(e) => setCredentials((prev) => ({ ...prev, username: e.target.value }))}
              className="velvoro-input h-12"
            />
          </div>

          <div className="space-y-3">
            <Label htmlFor="password" className="text-foreground font-medium">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={credentials.password}
              onChange={(e) => setCredentials((prev) => ({ ...prev, password: e.target.value }))}
              className="velvoro-input h-12"
            />
          </div>

          <Button
            onClick={handleLogin}
            className="velvoro-button-primary w-full h-12 text-base font-medium"
            disabled={!selectedRole || !credentials.username || !credentials.password}
          >
            Sign In to Dashboard
          </Button>

          <div className="text-center text-xs text-muted-foreground mt-4 px-3 py-2 rounded-md bg-muted/50">
            Demo Mode - No database connection required
          </div>
          
        </CardContent>
      </Card>
    </div>
  )
}
