import { type NextRequest, NextResponse } from "next/server"
import { verifyToken, getUserById } from "@/lib/auth"
import { query } from "@/lib/database"
import { orderCreationService } from "@/lib/services/order-creation-service"
import { actionLoggingService } from "@/lib/action-logging"
import { pickupMonitoringService } from "@/lib/services/pickup-monitoring-service"
import { ApiResponse } from "@/lib/types/order"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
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

    const { riderId, secondaryRiderId } = await request.json()
    const orderId = parseInt(params.id)

    if (!riderId) {
      return NextResponse.json({
        success: false,
        error: "Rider ID is required"
      } as ApiResponse, { status: 400 })
    }

    // Check if order exists and is assignable
    const order = await orderCreationService.getOrderById(orderId)
    if (!order) {
      return NextResponse.json({ 
        success: false, 
        error: "Order not found" 
      } as ApiResponse, { status: 404 })
    }

    if (!['pending', 'assigned'].includes(order.status)) {
      return NextResponse.json({
        success: false,
        error: "Order is not assignable in its current status"
      } as ApiResponse, { status: 400 })
    }

    // Assign order using the service
    await orderCreationService.assignOrderToRider(orderId, riderId)

    // Start pickup monitoring
    await pickupMonitoringService.startPickupTimer(orderId)

    // Get updated order
    const updatedOrder = await orderCreationService.getOrderById(orderId)

    // Log the assignment action
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'
    
    await actionLoggingService.logOrderAction(
      user,
      'assign_order',
      orderId.toString(),
      {
        riderId,
        secondaryRiderId,
        previousStatus: order.status,
        newStatus: 'assigned'
      },
      ipAddress,
      userAgent
    )

    return NextResponse.json({
      success: true,
      data: { order: updatedOrder },
      message: "Order assigned successfully"
    } as ApiResponse)
  } catch (error) {
    console.error("Assign order error:", error)
    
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
