import { type NextRequest, NextResponse } from "next/server"
import { verifyToken, getUserById } from "@/lib/auth"
import { orderCreationService } from "@/lib/services/order-creation-service"
import { actionLoggingService } from "@/lib/action-logging"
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

    const orderId = parseInt(params.id)

    // Check if order exists and is queueable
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
        error: "Order cannot be queued in its current status"
      } as ApiResponse, { status: 400 })
    }

    // Queue order for auto-assignment using the service
    await orderCreationService.queueForAutoAssignment(orderId)

    // Get updated order
    const updatedOrder = await orderCreationService.getOrderById(orderId)

    // Log the queue action
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'
    
    await actionLoggingService.logOrderAction(
      user,
      'queue_order',
      orderId.toString(),
      {
        previousStatus: order.status,
        newStatus: updatedOrder?.status,
        assignmentType: 'automatic'
      },
      ipAddress,
      userAgent
    )

    return NextResponse.json({
      success: true,
      data: { order: updatedOrder },
      message: "Order queued for automatic assignment"
    } as ApiResponse)
  } catch (error) {
    console.error("Queue order error:", error)
    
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