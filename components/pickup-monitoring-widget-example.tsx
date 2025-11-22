/**
 * Example usage of PickupMonitoringWidget component
 * This demonstrates how to integrate the widget into the controller dashboard
 */

"use client"

import { useState, useEffect } from "react"
import PickupMonitoringWidget from "./pickup-monitoring-widget"
import { PickupAlert } from "@/lib/types"

// Example mock data - in real implementation, this would come from API
const mockPickupAlerts: PickupAlert[] = [
  {
    orderId: 'ORD-001',
    orderNumber: 'ORD-20240115-001',
    riderName: 'John Doe',
    timeOverdue: 45, // Critical - over 30 minutes
    orderTitle: 'Urgent Medical Supplies',
    pickupLocation: '123 Main St, Downtown',
    assignedAt: new Date('2024-01-15T10:00:00Z')
  },
  {
    orderId: 'ORD-002',
    orderNumber: 'ORD-20240115-002',
    riderName: 'Jane Smith',
    timeOverdue: 15, // Warning - under 30 minutes
    orderTitle: 'Office Documents',
    pickupLocation: '456 Oak Ave, Midtown',
    assignedAt: new Date('2024-01-15T10:30:00Z')
  }
]

export default function PickupMonitoringWidgetExample() {
  const [alerts, setAlerts] = useState<PickupAlert[]>(mockPickupAlerts)

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setAlerts(currentAlerts => 
        currentAlerts.map(alert => ({
          ...alert,
          timeOverdue: alert.timeOverdue + 1 // Increment overdue time
        }))
      )
    }, 60000) // Update every minute

    return () => clearInterval(interval)
  }, [])

  // Handle alert actions
  const handleAlertAction = async (orderId: string, action: 'reassign' | 'contact' | 'dismiss') => {
    console.log(`Handling ${action} for order ${orderId}`)
    
    switch (action) {
      case 'reassign':
        // In real implementation, call API to reassign order
        console.log('Reassigning order to new rider...')
        // Remove from alerts after successful reassignment
        setAlerts(alerts => alerts.filter(alert => alert.orderId !== orderId))
        break
        
      case 'contact':
        // In real implementation, initiate contact with rider
        console.log('Contacting rider...')
        // Could show a contact modal or initiate phone call
        break
        
      case 'dismiss':
        // Remove alert from monitoring
        setAlerts(alerts => alerts.filter(alert => alert.orderId !== orderId))
        break
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Controller Dashboard - Pickup Monitoring</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Main pickup monitoring widget */}
        <PickupMonitoringWidget
          alerts={alerts}
          onAlertAction={handleAlertAction}
          refreshInterval={30000} // 30 seconds
          className="lg:col-span-1"
        />
        
        {/* Other dashboard components would go here */}
        <div className="bg-gray-100 p-6 rounded-lg">
          <h3 className="text-lg font-semibold mb-4">Other Dashboard Components</h3>
          <p className="text-gray-600">
            This is where other controller dashboard components would be placed,
            such as active orders, rider status, performance metrics, etc.
          </p>
        </div>
      </div>
      
      {/* Example of how to add the widget to existing controller dashboard */}
      <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="text-lg font-semibold text-blue-800 mb-2">Integration Notes</h3>
        <ul className="text-blue-700 space-y-1 text-sm">
          <li>• Add this widget to the controller dashboard as a new tab or sidebar component</li>
          <li>• Connect to real-time pickup monitoring API endpoints</li>
          <li>• Implement actual reassignment, contact, and dismissal functionality</li>
          <li>• Add notification sounds/alerts for critical overdue pickups</li>
          <li>• Consider adding filters for different alert severities</li>
        </ul>
      </div>
    </div>
  )
}