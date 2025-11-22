"use client"

import { useEffect, useState } from "react"
import RiderDashboard from "@/components/rider-dashboard"
import ControllerDashboard from "@/components/controller-dashboard"
import OTLDashboard from "@/components/otl-dashboard"
import RegionalDashboard from "@/components/regional-dashboard"
import AdminDashboard from "@/components/admin-dashboard"
import { Button } from "@/components/ui/button"
import { LogOut } from "lucide-react"

export default function DashboardPage() {
  const [userRole, setUserRole] = useState("")
  const [username, setUsername] = useState("")

  useEffect(() => {
    const role = localStorage.getItem("userRole")
    const user = localStorage.getItem("username")

    if (!role || !user) {
      window.location.href = "/"
      return
    }

    setUserRole(role)
    setUsername(user)
  }, [])

  const handleLogout = () => {
    localStorage.removeItem("userRole")
    localStorage.removeItem("username")
    window.location.href = "/"
  }

  const renderDashboard = () => {
    switch (userRole) {
      case "rider":
        return <RiderDashboard username={username} />
      case "controller":
        return <ControllerDashboard username={username} />
      case "otl":
        return <OTLDashboard username={username} />
      case "regional":
        return <RegionalDashboard username={username} />
      case "admin":
        return <AdminDashboard username={username} />
      default:
        return <div>Loading...</div>
    }
  }

  if (!userRole) {
    return <div>Loading...</div>
  }

  return (
    <div className="min-h-screen bg-background">
      <main className="w-full">{renderDashboard()}</main>
      
      {/* Logout Button - Fixed Position */}
      <div className="fixed top-4 right-4 z-50">
        <Button 
          variant="outline" 
          onClick={handleLogout} 
          className="flex items-center gap-2 bg-card/80 backdrop-blur-sm border-border hover:bg-accent"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </Button>
      </div>
    </div>
  )
}
