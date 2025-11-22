import { type NextRequest, NextResponse } from "next/server"
import { verifyToken, getUserById } from "@/lib/auth"
import { pickupMonitoringService } from "@/lib/services/pickup-monitoring-service"
import { actionLoggingService } from "@/lib/action-logging"
import { ApiResponse, PickupAlert } from "@/lib/types/order"

interface PickupAlertsResponse extends ApiResponse {
  data?: {
    alerts: PickupAlert[]
    totalCount: number
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")
    if (!token) {
      return NextResponse.json({ 
        success: false, 
        error: "Unauthorized" 
      } as PickupAlertsResponse, { status: 401 })
    }

    const decoded = verifyToken(token)
    const user = await getUserById(decoded.id)

    if (!user || !["controller", "otl", "admin"].includes(user.role)) {
      return NextResponse.json({ 
        success: false, 
        error: "Access denied" 
      } as PickupAlertsResponse, { status: 403 })
    }

    // Determine store filter based on user role
    let storeId: number | undefined
    if (user.role === 'controller' && user.storeId) {
      storeId = user.storeId
    } else if (user.role === 'otl') {
      // For OTL users, we'll get alerts for all stores they manage
      // For now, we'll not filter by store (they can see all their stores' alerts)
      storeId = undefined
    }
    // Admin users can see all alerts (no store filter)

    // Get overdue pickup alerts
    const alerts = await pickupMonitoringService.getOverduePickups(storeId)

    // Log the alert request
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'
    
    await actionLoggingService.logAction({
      userId: user.id,
      userRole: user.role,
      actionType: 'get_pickup_alerts',
      resourceType: 'pickup_monitor',
      details: {
        storeId,
        alertCount: alerts.length
      },
      ipAddress,
      userAgent
    })

    const response: PickupAlertsResponse = {
      success: true,
      data: {
        alerts,
        totalCount: alerts.length
      }
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Get pickup alerts error:", error)
    
    return NextResponse.json({
      success: false,
      error: "Internal server error"
    } as PickupAlertsResponse, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")
    if (!token) {
      return NextResponse.json({ 
        success: false, 
        error: "Unauthorized" 
      } as ApiResponse, { status: 401 })
    }

    const decoded = verifyToken(token)
    const user = await getUserById(decoded.id)

    if (!user || !["controller", "otl", "admin"].includes(user.role)) {
      return NextResponse.json({ 
        success: false, 
        error: "Access denied" 
      } as ApiResponse, { status: 403 })
    }

    const { action, orderId } = await request.json()

    if (!action || !orderId) {
      return NextResponse.json({
        success: false,
        error: "Action and order ID are required"
      } as ApiResponse, { status: 400 })
    }

    const validActions = ['dismiss', 'contact', 'reassign']
    if (!validActions.includes(action)) {
      return NextResponse.json({
        success: false,
        error: "Invalid action. Must be one of: dismiss, contact, reassign"
      } as ApiResponse, { status: 400 })
    }

    // Process the alert action
    let actionResult: string
    const orderIdNum = parseInt(orderId)

    switch (action) {
      case 'dismiss':
        // Cancel the pickup monitoring for this order
        await pickupMonitoringService.cancelPickupTimer(orderIdNum)
        actionResult = 'Alert dismissed'
        break
      
      case 'contact':
        // In a real system, this would trigger communication with the rider
        // For now, we'll just log the action
        actionResult = 'Rider contact initiated'
        break
      
      case 'reassign':
        // In a real system, this would trigger the reassignment workflow
        // For now, we'll just log the action and suggest manual reassignment
        actionResult = 'Order marked for reassignment'
        break
      
      default:
        throw new Error('Invalid action')
    }

    // Log the alert action
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'
    
    await actionLoggingService.logOrderAction(
      user,
      `pickup_alert_${action}`,
      orderId,
      {
        action,
        result: actionResult
      },
      ipAddress,
      userAgent
    )

    return NextResponse.json({
      success: true,
      message: actionResult
    } as ApiResponse)
  } catch (error) {
    console.error("Process pickup alert action error:", error)
    
    if (error instanceof Error) {
      return NextResponse.json({
        success: false,
        error: error.message
      } as ApiResponse, { status: 400 })
    }

    return NextResponse.json({
      success: false,
      error: "Internal server error"
    } as ApiResponse, { status: 500 })
  }
}