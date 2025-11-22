import { type NextRequest, NextResponse } from "next/server"
import { requireAuthWithLogging } from "@/lib/action-logging-middleware"
import { actionLoggingService } from "@/lib/action-logging"
import { query } from "@/lib/database"

export const PUT = requireAuthWithLogging(
  ['rider', 'controller', 'otl', 'regional_manager', 'central_admin'],
  {
    actionType: 'UPDATE_ORDER_STATUS',
    resourceType: 'order',
    resourceIdExtractor: (request) => {
      const url = new URL(request.url)
      const pathParts = url.pathname.split('/')
      return pathParts[pathParts.indexOf('orders') + 1]
    },
    logRequestBody: true,
  }
)(async (request: NextRequest, user) => {
  try {
    const url = new URL(request.url)
    const pathParts = url.pathname.split('/')
    const orderId = pathParts[pathParts.indexOf('orders') + 1]

    const { status, location } = await request.json()

    // Validate status transition
    const validStatuses = ["collected", "in_transit", "delivered", "returned", "cancelled"]
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ 
        success: false,
        error: "Invalid status" 
      }, { status: 400 })
    }

    // Get current order to check permissions and previous status
    const orderResult = await query(
      "SELECT * FROM orders WHERE id = $1",
      [orderId]
    )

    if (orderResult.rows.length === 0) {
      return NextResponse.json({ 
        success: false,
        error: "Order not found" 
      }, { status: 404 })
    }

    const currentOrder = orderResult.rows[0]

    // Check if user can update this order
    const canUpdate = 
      (user.role === "rider" && (currentOrder.assigned_rider_id === user.id || currentOrder.secondary_rider_id === user.id)) ||
      (user.role === "controller" && currentOrder.store_id === user.store_id) ||
      ["otl", "regional_manager", "central_admin"].includes(user.role)

    if (!canUpdate) {
      return NextResponse.json({ 
        success: false,
        error: "Access denied" 
      }, { status: 403 })
    }

    // Update order status with timestamp
    let updateQuery = "UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP"
    const queryParams = [status]
    let paramIndex = 2

    // Add timestamp fields based on status
    switch (status) {
      case "collected":
        updateQuery += `, collected_at = CURRENT_TIMESTAMP`
        break
      case "delivered":
        updateQuery += `, delivered_at = CURRENT_TIMESTAMP`
        break
      case "returned":
        updateQuery += `, returned_at = CURRENT_TIMESTAMP`
        break
    }

    updateQuery += ` WHERE id = $${paramIndex} RETURNING *`
    queryParams.push(orderId)

    const updateResult = await query(updateQuery, queryParams)
    const updatedOrder = updateResult.rows[0]

    // Add tracking entry if location provided
    if (location && user.role === "rider") {
      await query(
        `INSERT INTO order_tracking (order_id, rider_id, location, status, timestamp)
         VALUES ($1, $2, POINT($3, $4), $5, CURRENT_TIMESTAMP)`,
        [orderId, user.id, location.lat, location.lng, status]
      )
    }

    // Log the status change with comprehensive details
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'
    
    await actionLoggingService.logOrderAction(
      user,
      'update_order_status',
      orderId,
      {
        previousStatus: currentOrder.status,
        newStatus: status,
        location: location || null,
        orderNumber: currentOrder.order_number,
        title: currentOrder.title,
        statusTransition: `${currentOrder.status} → ${status}`,
        updatedBy: user.role,
        hasLocation: !!location
      },
      ipAddress,
      userAgent
    )

    return NextResponse.json({
      success: true,
      data: { order: updatedOrder },
      message: `Order status updated to ${status}`,
    })
  } catch (error) {
    console.error("Update order status error:", error)
    return NextResponse.json({ 
      success: false,
      error: "Internal server error" 
    }, { status: 500 })
  }
})