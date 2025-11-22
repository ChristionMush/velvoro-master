import { type NextRequest, NextResponse } from "next/server"
import { verifyToken, getUserById } from "@/lib/auth"
import { query } from "@/lib/database"
import { orderCreationService } from "@/lib/services/order-creation-service"
import { actionLoggingService } from "@/lib/action-logging"
import { pickupMonitoringService } from "@/lib/services/pickup-monitoring-service"
import { OrderFormData, ApiResponse, OrderCreationResponse } from "@/lib/types/order"

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const decoded = verifyToken(token)
    const user = await getUserById(decoded.id)

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    let ordersQuery = ""
    let queryParams: any[] = []

    switch (user.role) {
      case "rider":
        ordersQuery = `
          SELECT o.*, s.name as store_name
          FROM orders o
          JOIN stores s ON o.store_id = s.id
          WHERE o.assigned_rider_id = $1 OR o.secondary_rider_id = $1
          ORDER BY o.created_at DESC
        `
        queryParams = [user.id]
        break

      case "controller":
        ordersQuery = `
          SELECT o.*, s.name as store_name, 
                 u1.full_name as rider_name,
                 u2.full_name as secondary_rider_name
          FROM orders o
          JOIN stores s ON o.store_id = s.id
          LEFT JOIN users u1 ON o.assigned_rider_id = u1.id
          LEFT JOIN users u2 ON o.secondary_rider_id = u2.id
          WHERE o.store_id = $1
          ORDER BY o.created_at DESC
        `
        queryParams = [user.store_id]
        break

      case "otl":
        ordersQuery = `
          SELECT o.*, s.name as store_name,
                 u1.full_name as rider_name,
                 u2.full_name as secondary_rider_name
          FROM orders o
          JOIN stores s ON o.store_id = s.id
          LEFT JOIN users u1 ON o.assigned_rider_id = u1.id
          LEFT JOIN users u2 ON o.secondary_rider_id = u2.id
          WHERE s.otl_id = $1
          ORDER BY o.created_at DESC
        `
        queryParams = [user.id]
        break

      case "regional":
      case "admin":
        ordersQuery = `
          SELECT o.*, s.name as store_name,
                 u1.full_name as rider_name,
                 u2.full_name as secondary_rider_name
          FROM orders o
          JOIN stores s ON o.store_id = s.id
          LEFT JOIN users u1 ON o.assigned_rider_id = u1.id
          LEFT JOIN users u2 ON o.secondary_rider_id = u2.id
          ORDER BY o.created_at DESC
          LIMIT 100
        `
        break

      default:
        return NextResponse.json({ error: "Access denied" }, { status: 403 })
    }

    const result = await query(ordersQuery, queryParams)
    return NextResponse.json({ orders: result.rows })
  } catch (error) {
    console.error("Get orders error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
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

    const orderFormData: OrderFormData = await request.json()

    // Validate required fields
    const requiredFields = ['title', 'description', 'pickupLocation', 'deliveryLocation', 'customerName', 'customerPhone']
    const missingFields = requiredFields.filter(field => !orderFormData[field as keyof OrderFormData])
    
    if (missingFields.length > 0) {
      return NextResponse.json({
        success: false,
        error: "Missing required fields",
        errors: missingFields.map(field => ({
          field,
          message: `${field} is required`,
          code: 'REQUIRED_FIELD'
        }))
      } as ApiResponse, { status: 400 })
    }

    // Create order using the service
    const order = await orderCreationService.createOrder(orderFormData, user.id)

    // Log the order creation action
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'
    
    await actionLoggingService.logOrderAction(
      user,
      'create_order',
      order.id.toString(),
      {
        orderNumber: order.orderNumber,
        title: order.title,
        assignmentType: orderFormData.assignmentType,
        selectedRiderId: orderFormData.selectedRiderId
      },
      ipAddress,
      userAgent
    )

    // Start pickup monitoring if order was assigned
    if (order.assignedRiderId && order.status === 'assigned') {
      await pickupMonitoringService.startPickupTimer(order.id)
      
      // Log assignment action
      await actionLoggingService.logOrderAction(
        user,
        'assign_order',
        order.id.toString(),
        {
          riderId: order.assignedRiderId,
          assignmentType: orderFormData.assignmentType
        },
        ipAddress,
        userAgent
      )
    }

    const response: OrderCreationResponse = {
      success: true,
      data: {
        order,
        orderNumber: order.orderNumber
      },
      message: "Order created successfully"
    }

    return NextResponse.json(response, { status: 201 })
  } catch (error) {
    console.error("Create order error:", error)
    
    // Handle validation errors
    if (error instanceof Error && error.message.includes('Validation failed')) {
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
