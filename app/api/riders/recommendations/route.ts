import { type NextRequest, NextResponse } from "next/server"
import { verifyToken, getUserById } from "@/lib/auth"
import { orderCreationService } from "@/lib/services/order-creation-service"
import { actionLoggingService } from "@/lib/action-logging"
import { RiderRecommendationResponse } from "@/lib/types/order"

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "")
    if (!token) {
      return NextResponse.json({ 
        success: false, 
        error: "Unauthorized" 
      } as RiderRecommendationResponse, { status: 401 })
    }

    const decoded = verifyToken(token)
    const user = await getUserById(decoded.id)

    if (!user || !["controller", "otl", "admin"].includes(user.role)) {
      return NextResponse.json({ 
        success: false, 
        error: "Access denied" 
      } as RiderRecommendationResponse, { status: 403 })
    }

    // Get query parameters
    const { searchParams } = new URL(request.url)
    const pickupLocation = searchParams.get('pickupLocation')
    const storeId = searchParams.get('storeId')

    if (!pickupLocation) {
      return NextResponse.json({
        success: false,
        error: "Pickup location is required"
      } as RiderRecommendationResponse, { status: 400 })
    }

    // Determine store ID based on user role
    let targetStoreId: number | undefined
    if (user.role === 'controller' && user.storeId) {
      targetStoreId = user.storeId
    } else if (storeId) {
      targetStoreId = parseInt(storeId)
    }

    // Get rider recommendations
    const recommendations = await orderCreationService.getRecommendedRiders(
      pickupLocation, 
      targetStoreId
    )

    // Log the recommendation request
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    const userAgent = request.headers.get('user-agent') || 'unknown'
    
    await actionLoggingService.logAction({
      userId: user.id,
      userRole: user.role,
      actionType: 'get_rider_recommendations',
      resourceType: 'rider',
      details: {
        pickupLocation,
        storeId: targetStoreId,
        recommendationCount: recommendations.length
      },
      ipAddress,
      userAgent
    })

    const response: RiderRecommendationResponse = {
      success: true,
      data: {
        recommendations,
        totalCount: recommendations.length
      }
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Get rider recommendations error:", error)
    
    return NextResponse.json({
      success: false,
      error: "Internal server error"
    } as RiderRecommendationResponse, { status: 500 })
  }
}